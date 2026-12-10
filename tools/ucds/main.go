package main

import (
 "bufio"
 "crypto/sha256"
 "encoding/hex"
 "encoding/json"
 "errors"
 "flag"
 "fmt"
 "os"
 "path/filepath"
 "strings"
)
var zeroHash=strings.Repeat("0",64)
func main(){
 if len(os.Args)<2{fmt.Fprintln(os.Stderr,"usage: ucds-verifier <validate|verify-ledger>");os.Exit(2)}
 switch os.Args[1]{
 case "validate":
  fs:=flag.NewFlagSet("validate",flag.ExitOnError);root:=fs.String("root",".","repository root");_=fs.Parse(os.Args[2:])
  if err:=validateRepository(*root);err!=nil{fmt.Fprintln(os.Stderr,"VALIDATION_FAILED:",err);os.Exit(1)}
  fmt.Println("VALIDATION_PASSED: matrices, manifests, registry and contracts are consistent")
 case "verify-ledger":
  fs:=flag.NewFlagSet("verify-ledger",flag.ExitOnError);p:=fs.String("ledger","","JSONL ledger path");_=fs.Parse(os.Args[2:])
  n,err:=verifyLedger(*p);if err!=nil{fmt.Fprintln(os.Stderr,"AVS_FAILED:",err);os.Exit(1)}
  fmt.Printf("AVS_INTEGRITY_PASSED: %d records; integrity only, not claim validation\n",n)
 default:fmt.Fprintln(os.Stderr,"unknown command:",os.Args[1]);os.Exit(2)
 }
}
func readJSON(p string,v any)error{b,e:=os.ReadFile(p);if e!=nil{return e};if e=json.Unmarshal(b,v);e!=nil{return fmt.Errorf("%s: %w",p,e)};return nil}
func validateRepository(root string)error{
 root,e:=filepath.Abs(root);if e!=nil{return e}
 var inventory struct{Domains []struct{Domain string `json:"domain"`;Matrix string `json:"matrix"`;Count int `json:"component_count"`} `json:"domains"`}
 if e:=readJSON(filepath.Join(root,"governance/MATRIX_INVENTORY.json"),&inventory);e!=nil{return e}
 if len(inventory.Domains)!=3{return errors.New("matrix inventory must list exactly three domains")}
 expected:=map[string]string{"EXISTING":"governance/matrices/existing.json","MYTHICAL":"governance/matrices/mythical.json","EXPERIMENTAL":"governance/matrices/experimental.json"}
 seenDomains:=map[string]bool{}
 for _,d:=range inventory.Domains{if expected[d.Domain]!=d.Matrix{return fmt.Errorf("invalid matrix mapping for %s",d.Domain)};if seenDomains[d.Domain]{return fmt.Errorf("duplicate matrix domain %s",d.Domain)};seenDomains[d.Domain]=true;var matrix map[string]any;if e:=readJSON(filepath.Join(root,d.Matrix),&matrix);e!=nil{return e};if matrix["domain"]!=d.Domain{return fmt.Errorf("%s matrix domain label mismatch",d.Domain)};items,ok:=matrix["components"].([]any);if !ok||len(items)!=d.Count{return fmt.Errorf("%s matrix component count mismatch",d.Domain)}}
 if len(seenDomains)!=3{return errors.New("matrix inventory is missing a domain")}
 for _,n:=range []string{"existing","mythical","experimental"}{var m map[string]any;if e:=readJSON(filepath.Join(root,"governance/matrices",n+".json"),&m);e!=nil{return e};if m["version"]!="1.0.0"{return fmt.Errorf("%s matrix version mismatch",n)};if _,ok:=m["components"].([]any);!ok{return fmt.Errorf("%s components must be an array",n)}}
 var dm struct{Divisions []struct{ID string `json:"division_id"`;Domain string `json:"domain_profile"`} `json:"divisions"`}
 if e:=readJSON(filepath.Join(root,"governance/DIVISION_MANIFESTS.json"),&dm);e!=nil{return e};if len(dm.Divisions)==0{return errors.New("division manifests empty")}
 seen:=map[string]bool{};for _,d:=range dm.Divisions{if d.ID==""||seen[d.ID]{return fmt.Errorf("missing or duplicate division id %q",d.ID)};seen[d.ID]=true;if d.Domain!="EXISTING"&&d.Domain!="MYTHICAL"&&d.Domain!="EXPERIMENTAL"{return fmt.Errorf("%s has invalid domain %s",d.ID,d.Domain)}}
 var reg struct{Manifest string `json:"division_manifest"`;IDs []string `json:"division_ids"`}
 if e:=readJSON(filepath.Join(root,"governance/INTEGRATION_REGISTRY.json"),&reg);e!=nil{return e};if reg.Manifest!="governance/DIVISION_MANIFESTS.json"||len(reg.IDs)!=len(seen){return errors.New("registry/manifest reference mismatch")}
 for _,id:=range reg.IDs{if !seen[id]{return fmt.Errorf("registry references unknown division %s",id)}}
 var contracts struct{Defs map[string]json.RawMessage `json:"$defs"`;Schema string `json:"$schema"`}
 if e:=readJSON(filepath.Join(root,"governance/contracts.schema.json"),&contracts);e!=nil{return e};if contracts.Schema!="https://json-schema.org/draft/2020-12/schema"||len(contracts.Defs)!=8{return fmt.Errorf("expected eight Draft 2020-12 contract definitions, found %d",len(contracts.Defs))}
 for name,raw:=range contracts.Defs{var s map[string]any;if e:=json.Unmarshal(raw,&s);e!=nil{return fmt.Errorf("%s: %w",name,e)};if _,ok:=s["required"].([]any);!ok{return fmt.Errorf("%s has no required array",name)}}
 fmt.Printf("DIVISIONS=%d CONTRACTS=%d\n",len(seen),len(contracts.Defs));return nil
}
func verifyLedger(path string)(int,error){
 if strings.TrimSpace(path)==""{return 0,errors.New("ledger path required")};f,e:=os.Open(path);if e!=nil{return 0,e};defer f.Close()
 sc:=bufio.NewScanner(f);sc.Buffer(make([]byte,4096),1024*1024);prev:=zeroHash;seen:=map[string]bool{};count:=0
 for sc.Scan(){line:=strings.TrimSpace(sc.Text());if line==""{continue};var r struct{Event map[string]any `json:"event"`;Previous string `json:"previous_hash"`;Hash string `json:"record_hash"`}
  if e:=json.Unmarshal([]byte(line),&r);e!=nil{return count,e};if r.Event==nil{return count,fmt.Errorf("line %d missing event",count+1)}
  id,_:=r.Event["evidence_id"].(string);if id==""||seen[id]{return count,fmt.Errorf("line %d missing or duplicate evidence_id",count+1)};if r.Previous!=prev{return count,fmt.Errorf("line %d previous_hash mismatch",count+1)}
  result,_:=r.Event["result"].(string);if result!="PASS"&&result!="FAIL"&&result!="INCONCLUSIVE"&&result!="NOT_RUN"{return count,fmt.Errorf("line %d invalid result",count+1)}
  for _,k:=range []string{"schema_version","subject_id","evidence_type","verification_method","limitations","timestamp","reviewer_or_process"}{if _,ok:=r.Event[k];!ok{return count,fmt.Errorf("line %d missing %s",count+1,k)}}
  body,_:=json.Marshal(struct{Event map[string]any `json:"event"`;Previous string `json:"previous_hash"`}{r.Event,r.Previous});sum:=sha256.Sum256(body);expected:=hex.EncodeToString(sum[:]);if r.Hash!=expected{return count,fmt.Errorf("line %d record_hash mismatch",count+1)}
  prev=r.Hash;seen[id]=true;count++
 }
 if e:=sc.Err();e!=nil{return count,e};if count==0{return 0,errors.New("NO_EVIDENCE_RECORDS: empty ledger is not a passing audit")};return count,nil
}

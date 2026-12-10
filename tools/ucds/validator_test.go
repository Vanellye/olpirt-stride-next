package main
import("crypto/sha256";"encoding/hex";"encoding/json";"os";"path/filepath";"strings";"testing")
func TestEmptyLedgerIsNotPass(t *testing.T){p:=filepath.Join(t.TempDir(),"ledger.jsonl");_=os.WriteFile(p,[]byte(""),0600);_,e:=verifyLedger(p);if e==nil||!strings.Contains(e.Error(),"NO_EVIDENCE_RECORDS"){t.Fatalf("expected no-evidence error, got %v",e)}}
func TestValidEvidenceChain(t *testing.T){p:=filepath.Join(t.TempDir(),"ledger.jsonl");ev:=map[string]any{"evidence_id":"EV-1","schema_version":"1.0.0","subject_id":"DIV-CANIS","evidence_type":"unit_test","verification_method":"go test","result":"PASS","limitations":[]any{},"timestamp":"2026-12-10T00:00:00Z","reviewer_or_process":"test"};body,_:=json.Marshal(struct{Event map[string]any `json:"event"`;Previous string `json:"previous_hash"`}{ev,zeroHash});sum:=sha256.Sum256(body);rec:=map[string]any{"event":ev,"previous_hash":zeroHash,"record_hash":hex.EncodeToString(sum[:])};line,_:=json.Marshal(rec);_=os.WriteFile(p,append(line,10),0600);n,e:=verifyLedger(p);if e!=nil||n!=1{t.Fatalf("expected one valid record, n=%d err=%v",n,e)}}
func TestMissingInventoryRejected(t *testing.T){if e:=validateRepository(t.TempDir());e==nil{t.Fatal("expected missing inventory failure")}}

func TestValidateRepositoryCurrentCheckout(t *testing.T) {
	root := filepath.Join("..", "..")
	if err := validateRepository(root); err != nil {
		t.Fatalf("repository structural validation failed: %v", err)
	}
}

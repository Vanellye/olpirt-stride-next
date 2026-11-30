#!/usr/bin/env python3
"""Ɣơ bootstrap compiler: shared parser/typed IR, C++ and LLVM-IR backends."""
import argparse, dataclasses, pathlib, re, sys

TOKEN = re.compile(r"\s+|//[^\n]*|[A-Za-z_][A-Za-z0-9_]*|[0-9]+|->|==|[+*/(){}:,;=\-]")
@dataclasses.dataclass
class Tok:
    kind: str
    value: str
    pos: int
class Error(Exception): pass
class Lexer:
    def __init__(self, text):
        self.items=[]
        pos=0
        while pos<len(text):
            m=TOKEN.match(text,pos)
            if not m: raise Error(f"lex error at byte {pos}: {text[pos:pos+16]!r}")
            v=m.group(0); start=pos; pos=m.end()
            if v.isspace() or v.startswith("//"): continue
            kind="id" if v[0].isalpha() or v[0]=="_" else ("int" if v[0].isdigit() else v)
            self.items.append(Tok(kind,v,start))
        self.items.append(Tok("eof","",len(text)))
class Parser:
    def __init__(self,text): self.ts=Lexer(text).items; self.i=0
    def peek(self): return self.ts[self.i]
    def take(self,v=None):
        t=self.peek()
        if v is not None and t.value!=v: raise Error(f"parse error at {t.pos}: expected {v!r}, got {t.value!r}")
        self.i+=1; return t
    def ident(self):
        t=self.take()
        if t.kind!="id": raise Error(f"expected identifier at {t.pos}")
        return t.value
    def typ(self):
        t=self.ident()
        if t not in ("i32","i64"): raise Error(f"unsupported type {t!r}")
        return t
    def program(self):
        fs=[]
        while self.peek().kind!="eof":
            self.take("fn"); name=self.ident(); self.take("("); args=[]
            if self.peek().value!=")":
                while True:
                    n=self.ident(); self.take(":"); ty=self.typ(); args.append((n,ty))
                    if self.peek().value!=",": break
                    self.take(",")
            self.take(")"); self.take("->"); ret=self.typ(); self.take("{")
            body=[]
            while self.peek().value!="}":
                if self.peek().value=="let":
                    self.take("let"); n=self.ident(); self.take(":"); ty=self.typ(); self.take("="); e=self.expr(); self.take(";")
                    body.append(("let",n,ty,e))
                else:
                    self.take("return"); e=self.expr(); self.take(";"); body.append(("return",e))
                    if self.peek().value!="}": raise Error("only one terminal return is supported")
            self.take("}"); fs.append((name,args,ret,body))
        if not fs or not any(f[0]=="main" and not f[1] and f[2]=="i32" for f in fs):
            raise Error("program requires fn main() -> i32")
        names=[f[0] for f in fs]
        if len(names)!=len(set(names)): raise Error("duplicate function")
        return fs
    def expr(self,minp=0):
        t=self.take()
        if t.kind=="int": left=("num",int(t.value))
        elif t.value=="(": left=self.expr(); self.take(")")
        elif t.kind=="id":
            if self.peek().value=="(":
                self.take("("); args=[]
                if self.peek().value!=")":
                    while True:
                        args.append(self.expr())
                        if self.peek().value!=",": break
                        self.take(",")
                self.take(")"); left=("call",t.value,args)
            else: left=("var",t.value)
        elif t.value=="-": left=("neg",self.expr(30))
        else: raise Error(f"expected expression at {t.pos}")
        prec={"+":10,"-":10,"*":20,"/":20}
        while self.peek().value in prec and prec[self.peek().value]>=minp:
            op=self.take().value; right=self.expr(prec[op]+1); left=("bin",op,left,right)
        return left

def check(fs):
    signatures={n:([t for _,t in a],r) for n,a,r,_ in fs}
    for n,args,ret,body in fs:
        env={k:v for k,v in args}; returned=False
        for st in body:
            if st[0]=="let":
                _,name,ty,e=st
                if name in env: raise Error(f"{n}: duplicate binding {name}")
                got=infer(e,env,signatures)
                if got!=ty: raise Error(f"{n}: binding {name} expects {ty}, got {got}")
                env[name]=ty
            else:
                got=infer(st[1],env,signatures)
                if got!=ret: raise Error(f"{n}: return expects {ret}, got {got}")
                returned=True
        if not returned: raise Error(f"{n}: missing return")
def infer(e,env,sigs):
    k=e[0]
    if k=="num": return "i32" if e[1] < 2**31 else "i64"
    if k=="var":
        if e[1] not in env: raise Error(f"unknown variable {e[1]}")
        return env[e[1]]
    if k=="neg": return infer(e[1],env,sigs)
    if k=="bin":
        a=infer(e[2],env,sigs); b=infer(e[3],env,sigs)
        if a!=b: raise Error(f"arithmetic type mismatch: {a} and {b}")
        return a
    if k=="call":
        if e[1] not in sigs: raise Error(f"unknown function {e[1]}")
        params,ret=sigs[e[1]]
        if len(params)!=len(e[2]): raise Error(f"{e[1]} argument count mismatch")
        for x,t in zip(e[2],params):
            if infer(x,env,sigs)!=t: raise Error(f"{e[1]} argument type mismatch")
        return ret
def cpp_expr(e):
    if e[0]=="num": return str(e[1])
    if e[0]=="var": return e[1]
    if e[0]=="neg": return "(-"+cpp_expr(e[1])+")"
    if e[0]=="bin": return "("+cpp_expr(e[2])+e[1]+cpp_expr(e[3])+")"
    if e[0]=="call": return e[1]+"("+", ".join(map(cpp_expr,e[2]))+")"
def emit_cpp(fs):
    out=["#include <cstdint>"]
    for n,args,r,body in fs:
        ty="std::int32_t" if r=="i32" else "std::int64_t"
        params=", ".join(("std::int32_t" if t=="i32" else "std::int64_t")+" "+v for v,t in args)
        out.append(f'extern "C" {ty} gy0_{n}({params}) {{')
        for st in body:
            if st[0]=="let": out.append(f"  {'std::int32_t' if st[2]=='i32' else 'std::int64_t'} {st[1]} = {cpp_expr(st[3])};")
            else: out.append("  return "+cpp_expr(st[1])+";")
        out.append("}")
    return "\n".join(out)+"\n"
def emit_llvm(fs):
    sigs={n:([t for _,t in a],r) for n,a,r,_ in fs}; out=['; Ɣơ direct LLVM IR backend', 'target triple = "unknown-unknown-unknown"']
    def typ(t): return "i32" if t=="i32" else "i64"
    for n,args,r,body in fs:
        params=", ".join(f"{typ(t)} %arg{i}" for i,(_,t) in enumerate(args))
        out.append(f"define {typ(r)} @gy0_{n}({params}) {{"); out.append("entry:")
        env={name:f"%arg{i}" for i,(name,_) in enumerate(args)}; counter=[0]
        def gen(e):
            k=e[0]
            if k=="num": return str(e[1])
            if k=="var": return env[e[1]]
            if k=="neg":
                v=gen(e[1]); z=f"%v{counter[0]}"; counter[0]+=1; out.append(f"  {z} = sub {typ(infer(e[1],{x:t for x,t in args},sigs))} 0, {v}"); return z
            if k=="bin":
                l=gen(e[2]); rr=gen(e[3]); z=f"%v{counter[0]}"; counter[0]+=1
                t=infer(e,{x:t for x,t in args},sigs); op={"+":"add","-":"sub","*":"mul","/":"sdiv"}[e[1]]
                out.append(f"  {z} = {op} {typ(t)} {l}, {rr}"); return z
            raise Error("direct LLVM backend currently requires call-free expressions")
        for st in body:
            if st[0]=="let": env[st[1]]=gen(st[3])
            else: out.append(f"  ret {typ(r)} {gen(st[1])}")
        out.append("}")
    return "\n".join(out)+"\n"
def main():
    ap=argparse.ArgumentParser(); ap.add_argument("source"); ap.add_argument("--emit",choices=["ir","cpp","llvm"],default="ir"); ap.add_argument("-o","--output")
    a=ap.parse_args()
    try:
        fs=Parser(pathlib.Path(a.source).read_text(encoding="utf-8")).program(); check(fs)
        text={"ir":repr(fs),"cpp":emit_cpp(fs),"llvm":emit_llvm(fs)}[a.emit]
        if a.output: pathlib.Path(a.output).write_text(text,encoding="utf-8")
        else: print(text,end="")
    except (Error,OSError) as e: print(f"Ɣơ: {e}",file=sys.stderr); return 1
    return 0
if __name__=="__main__": sys.exit(main())

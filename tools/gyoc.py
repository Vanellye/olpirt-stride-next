#!/usr/bin/env python3
"""Ɣơ bootstrap frontend: lexer, parser, typed IR, source diagnostics, C++ and LLVM IR."""
import argparse, dataclasses, json, pathlib, re, sys

@dataclasses.dataclass(frozen=True)
class Token:
    kind: str
    value: str
    offset: int
    line: int
    column: int

class GyoError(Exception):
    def __init__(self, message, token=None):
        self.message, self.token = message, token
        super().__init__(message)

class Lexer:
    pattern = re.compile(r"(?P<ws>\s+)|(?P<comment>//[^\n]*)|(?P<id>[A-Za-z_][A-Za-z0-9_]*)|(?P<int>[0-9]+)|(?P<op>->|[+*/(){}:,;=\-])")
    def __init__(self, source, filename="<input>"):
        self.source, self.filename, self.tokens = source, filename, []
        pos, line, col = 0, 1, 1
        while pos < len(source):
            m = self.pattern.match(source, pos)
            if not m:
                raise GyoError(f"unrecognized character {source[pos]!r}", Token("invalid", source[pos], pos, line, col))
            value, kind = m.group(), m.lastgroup
            tok = Token(kind, value, pos, line, col)
            if kind not in ("ws", "comment"): self.tokens.append(tok)
            for ch in value:
                if ch == "\n": line, col = line + 1, 1
                else: col += 1
            pos = m.end()
        self.tokens.append(Token("eof", "", pos, line, col))

@dataclasses.dataclass
class Expr:
    kind: str
    value: object
    children: list
    token: Token
    type: str = None

@dataclasses.dataclass
class Stmt:
    kind: str
    name: str
    declared_type: str
    expr: Expr
    token: Token

@dataclasses.dataclass
class Function:
    name: str
    params: list
    result: str
    body: list
    token: Token

@dataclasses.dataclass
class Program:
    functions: list

class Parser:
    def __init__(self, source, filename="<input>"):
        self.tokens = Lexer(source, filename).tokens
        self.i, self.filename = 0, filename
    def peek(self): return self.tokens[self.i]
    def take(self, value=None):
        t = self.peek()
        if value is not None and t.value != value: raise GyoError(f"expected {value!r}, found {t.value or 'end of file'!r}", t)
        self.i += 1
        return t
    def identifier(self):
        t = self.take()
        if t.kind != "id" or t.value in ("fn", "let", "return"): raise GyoError("expected identifier", t)
        return t
    def type_name(self):
        t = self.identifier()
        if t.value not in ("i32", "i64"): raise GyoError(f"unsupported type {t.value!r}; expected i32 or i64", t)
        return t.value
    def parse(self):
        functions = []
        while self.peek().kind != "eof":
            start = self.take("fn")
            name = self.identifier().value
            self.take("("); params = []
            if self.peek().value != ")":
                while True:
                    p = self.identifier(); self.take(":"); params.append((p.value, self.type_name(), p))
                    if self.peek().value != ",": break
                    self.take(",")
            self.take(")"); self.take("->"); result = self.type_name(); self.take("{")
            body = []
            while self.peek().value != "}":
                if self.peek().kind == "eof": raise GyoError("unterminated function body", self.peek())
                t = self.peek()
                if t.value == "let":
                    self.take(); n = self.identifier(); self.take(":"); ty = self.type_name(); self.take("=")
                    e = self.expression(); self.take(";"); body.append(Stmt("let", n.value, ty, e, n))
                elif t.value == "return":
                    self.take(); e = self.expression(); self.take(";"); body.append(Stmt("return", None, None, e, t))
                    if self.peek().value != "}": raise GyoError("return must be the final statement in this language subset", self.peek())
                else: raise GyoError("expected let or return statement", t)
            self.take("}")
            functions.append(Function(name, params, result, body, start))
        if not functions: raise GyoError("program must define fn main() -> i32", self.peek())
        names = [f.name for f in functions]
        if len(names) != len(set(names)): raise GyoError("duplicate function declaration", next(f.token for f in functions if names.count(f.name) > 1))
        if not any(f.name == "main" and not f.params and f.result == "i32" for f in functions):
            raise GyoError("program must define fn main() -> i32", functions[0].token)
        return Program(functions)
    def expression(self, min_precedence=0):
        t = self.take()
        if t.kind == "int": left = Expr("number", int(t.value), [], t)
        elif t.value == "(":
            left = self.expression(); self.take(")")
        elif t.value == "-": left = Expr("neg", "-", [self.expression(30)], t)
        elif t.kind == "id":
            if self.peek().value == "(":
                self.take("("); args = []
                if self.peek().value != ")":
                    while True:
                        args.append(self.expression())
                        if self.peek().value != ",": break
                        self.take(",")
                self.take(")"); left = Expr("call", t.value, args, t)
            else: left = Expr("variable", t.value, [], t)
        else: raise GyoError("expected expression", t)
        precedence = {"+":10, "-":10, "*":20, "/":20}
        while self.peek().value in precedence and precedence[self.peek().value] >= min_precedence:
            op = self.take(); right = self.expression(precedence[op.value] + 1)
            left = Expr("binary", op.value, [left, right], op)
        return left

def type_check(program):
    signatures = {f.name: ([p[1] for p in f.params], f.result) for f in program.functions}
    for f in program.functions:
        env = {}
        for name, ty, tok in f.params:
            if name in env: raise GyoError(f"duplicate parameter {name!r}", tok)
            env[name] = ty
        returned = False
        for st in f.body:
            if st.kind == "let":
                if st.name in env: raise GyoError(f"duplicate binding {st.name!r}", st.token)
                actual = infer(st.expr, env, signatures)
                if actual != st.declared_type: raise GyoError(f"binding {st.name!r} declares {st.declared_type} but expression has type {actual}", st.token)
                env[st.name] = st.declared_type
            else:
                actual = infer(st.expr, env, signatures)
                if actual != f.result: raise GyoError(f"return type is {actual}; function requires {f.result}", st.token)
                returned = True
        if not returned: raise GyoError(f"function {f.name!r} has no return statement", f.token)
    return program

def infer(e, env, signatures):
    if e.kind == "number":
        if e.value > 2**63-1: raise GyoError("integer literal exceeds i64 range", e.token)
        e.type = "i32" if e.value <= 2**31-1 else "i64"
    elif e.kind == "variable":
        if e.value not in env: raise GyoError(f"unknown variable {e.value!r}", e.token)
        e.type = env[e.value]
    elif e.kind == "neg":
        e.type = infer(e.children[0], env, signatures)
    elif e.kind == "binary":
        a, b = (infer(x, env, signatures) for x in e.children)
        if a != b: raise GyoError(f"operator {e.value!r} cannot combine {a} and {b}", e.token)
        e.type = a
    elif e.kind == "call":
        if e.value not in signatures: raise GyoError(f"unknown function {e.value!r}", e.token)
        params, result = signatures[e.value]
        if len(params) != len(e.children): raise GyoError(f"function {e.value!r} expects {len(params)} arguments, got {len(e.children)}", e.token)
        for arg, expected in zip(e.children, params):
            actual = infer(arg, env, signatures)
            if actual != expected: raise GyoError(f"argument type is {actual}; expected {expected}", arg.token)
        e.type = result
    return e.type

def cpp_expr(e):
    if e.kind == "number": return str(e.value)
    if e.kind == "variable": return e.value
    if e.kind == "neg": return "(-" + cpp_expr(e.children[0]) + ")"
    if e.kind == "binary": return "(" + cpp_expr(e.children[0]) + e.value + cpp_expr(e.children[1]) + ")"
    if e.kind == "call": return "gy0_" + e.value + "(" + ", ".join(cpp_expr(x) for x in e.children) + ")"

def emit_cpp(program):
    out = ["#include <cstdint>"]
    for f in program.functions:
        ty = "std::int32_t" if f.result == "i32" else "std::int64_t"
        params = ", ".join(("std::int32_t" if t == "i32" else "std::int64_t") + " " + n for n,t,_ in f.params)
        out.append(f'extern "C" {ty} gy0_{f.name}({params}) {{')
        for st in f.body:
            if st.kind == "let": out.append(f"  {'std::int32_t' if st.declared_type == 'i32' else 'std::int64_t'} {st.name} = {cpp_expr(st.expr)};")
            else: out.append("  return " + cpp_expr(st.expr) + ";")
        out.append("}")
    return "\n".join(out) + "\n"

def emit_llvm(program):
    sigs = {f.name: ([p[1] for p in f.params], f.result) for f in program.functions}
    out = ['; Ɣơ direct LLVM IR backend', 'target triple = "unknown-unknown-unknown"']
    def irtype(t): return "i32" if t == "i32" else "i64"
    for f in program.functions:
        params = ", ".join(f"{irtype(t)} %arg{i}" for i,(_,t,_) in enumerate(f.params))
        out.extend([f"define {irtype(f.result)} @gy0_{f.name}({params}) {{", "entry:"])
        env = {n:f"%arg{i}" for i,(n,_,_) in enumerate(f.params)}
        envtypes = {n:t for n,t,_ in f.params}; counter = [0]
        def gen(e):
            if e.kind == "number": return str(e.value)
            if e.kind == "variable": return env[e.value]
            if e.kind == "neg":
                v = gen(e.children[0]); z = f"%v{counter[0]}"; counter[0]+=1
                out.append(f"  {z} = sub {irtype(e.type)} 0, {v}"); return z
            if e.kind == "binary":
                l, r = gen(e.children[0]), gen(e.children[1]); z=f"%v{counter[0]}"; counter[0]+=1
                op = {"+":"add", "-":"sub", "*":"mul", "/":"sdiv"}[e.value]
                out.append(f"  {z} = {op} {irtype(e.type)} {l}, {r}"); return z
            if e.kind == "call":
                vals = [gen(x) for x in e.children]
                args = ", ".join(f"{irtype(t)} {v}" for t,v in zip(sigs[e.value][0], vals))
                z=f"%v{counter[0]}"; counter[0]+=1
                out.append(f"  {z} = call {irtype(e.type)} @gy0_{e.value}({args})"); return z
            raise GyoError("unsupported expression in direct backend", e.token)
        for st in f.body:
            if st.kind == "let":
                env[st.name] = gen(st.expr); envtypes[st.name] = st.declared_type
            else: out.append(f"  ret {irtype(f.result)} {gen(st.expr)}")
        out.append("}")
    return "\n".join(out) + "\n"

def emit_ir(program):
    """Stable JSON serialization of the typed, backend-neutral Ɣơ AST/IR."""
    def normalize(value):
        if dataclasses.is_dataclass(value):
            return {field.name: normalize(getattr(value, field.name)) for field in dataclasses.fields(value)}
        if isinstance(value, list): return [normalize(item) for item in value]
        if isinstance(value, tuple): return [normalize(item) for item in value]
        return value
    return json.dumps({"ir_version": 1, "language": "ɣơ", "functions": normalize(program.functions)}, sort_keys=True, indent=2) + "\\n"

def diagnostics(error, filename):
    t = error.token
    if t: return f"{filename}:{t.line}:{t.column}: error: {error.message}"
    return f"{filename}: error: {error.message}"

def main(argv=None):
    ap = argparse.ArgumentParser(description="Ɣơ compiler bootstrap")
    ap.add_argument("source"); ap.add_argument("--emit", choices=("ir","cpp","llvm"), default="ir")
    ap.add_argument("-o","--output")
    args = ap.parse_args(argv); path = pathlib.Path(args.source)
    try:
        program = type_check(Parser(path.read_text(encoding="utf-8"), str(path)).parse())
        emitted = {"ir":emit_ir(program), "cpp":emit_cpp(program), "llvm":emit_llvm(program)}[args.emit]
        if args.output: pathlib.Path(args.output).write_text(emitted, encoding="utf-8")
        else: sys.stdout.write(emitted)
        return 0
    except GyoError as e:
        print(diagnostics(e, str(path)), file=sys.stderr); return 1
    except OSError as e:
        print(f"{path}: error: {e}", file=sys.stderr); return 1

if __name__ == "__main__": sys.exit(main())

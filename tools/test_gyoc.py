import pathlib, subprocess, tempfile, unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
COMP=ROOT/"tools/gyoc.py"
class GyoDIGTests(unittest.TestCase):
 def compile(self, source, backend="ir"):
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d)/"case.go"; p.write_text(source,encoding="utf-8")
   return subprocess.run(["python3",str(COMP),str(p),"--emit",backend],capture_output=True,text=True)
 def test_valid_frontend(self):
  src="fn main() -> i32 { let answer: i32 = 6 * 7; return answer; }"
  r=self.compile(src); self.assertEqual(r.returncode,0,r.stderr)
 def test_cpp_and_llvm_emit_same_program(self):
  src="fn twice(x: i32) -> i32 { return x * 2; } fn main() -> i32 { return twice(21); }"
  c=self.compile(src,"cpp"); l=self.compile(src,"llvm")
  self.assertEqual(c.returncode,0,c.stderr); self.assertEqual(l.returncode,0,l.stderr)
  self.assertIn("gy0_twice",c.stdout); self.assertIn("@gy0_twice",l.stdout)
 def test_lex_error_has_location(self):
  r=self.compile("fn main() -> i32 { return @; }")
  self.assertNotEqual(r.returncode,0); self.assertRegex(r.stderr,r"case.go:1:\d+: error:")
 def test_parse_error_has_location(self):
  r=self.compile("fn main( -> i32 { return 0; }")
  self.assertNotEqual(r.returncode,0); self.assertRegex(r.stderr,r"case.go:1:\d+: error:")
 def test_unknown_variable(self):
  r=self.compile("fn main() -> i32 { return ghost; }")
  self.assertNotEqual(r.returncode,0); self.assertIn("unknown variable",r.stderr)
 def test_type_mismatch(self):
  r=self.compile("fn main() -> i32 { let x: i64 = 3; return x; }")
  self.assertNotEqual(r.returncode,0); self.assertIn("declares i64",r.stderr)
 def test_unknown_function_and_arity(self):
  self.assertIn("unknown function",self.compile("fn main() -> i32 { return nope(); }").stderr)
  src="fn f(x: i32) -> i32 { return x; } fn main() -> i32 { return f(); }"
  self.assertIn("expects 1 arguments",self.compile(src).stderr)
 def test_duplicate_binding(self):
  src="fn main() -> i32 { let x: i32 = 1; let x: i32 = 2; return x; }"
  self.assertIn("duplicate binding",self.compile(src).stderr)
if __name__=="__main__": unittest.main()

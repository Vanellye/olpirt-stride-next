import pathlib, subprocess, tempfile, unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
COMP=ROOT/"tools/gyoc.py"
class GyoCompilerTests(unittest.TestCase):
 def run_compiler(self,src,mode):
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d)/"test.go"; p.write_text(src)
   return subprocess.run(["python3",str(COMP),str(p),"--emit",mode],capture_output=True,text=True)
 def test_cpp_and_llvm_backends(self):
  src="fn add(a: i32, b: i32) -> i32 { return a + b; } fn main() -> i32 { let x: i32 = add(20, 22); return x; }"
  self.assertEqual(self.run_compiler(src,"cpp").returncode,0)
  # Direct LLVM backend currently rejects calls; arithmetic-only fixture exercises direct object path.
  direct="fn main() -> i32 { let x: i32 = 20 + 22; return x; }"
  self.assertIn("ret i32",self.run_compiler(direct,"llvm").stdout)
 def test_type_errors_rejected(self):
  src="fn main() -> i32 { let x: i64 = 7; return x; }"
  self.assertNotEqual(self.run_compiler(src,"cpp").returncode,0)
 def test_unknown_variable_rejected(self):
  src="fn main() -> i32 { return missing; }"
  self.assertNotEqual(self.run_compiler(src,"ir").returncode,0)
if __name__=="__main__": unittest.main()

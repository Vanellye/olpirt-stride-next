import json
import pathlib
import subprocess
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
COMPILER = ROOT / "tools" / "gyoc.py"
FIXTURE = ROOT / "tools" / "fixtures" / "valid" / "drive_slow.og"


class GyoOgTests(unittest.TestCase):
    def test_og_extension_compiles_to_typed_ir(self):
        result = subprocess.run([sys.executable, str(COMPILER), str(FIXTURE), "--emit", "ir"],
                                capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        data = json.loads(result.stdout)
        self.assertEqual(data["language"], "ɣơ")
        self.assertEqual(data["ir_version"], 1)
        self.assertEqual(data["functions"][0]["name"], "bounded_step")

    def test_og_extension_emits_both_backends(self):
        for backend in ("cpp", "llvm"):
            result = subprocess.run([sys.executable, str(COMPILER), str(FIXTURE), "--emit", backend],
                                    capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn("gy0_bounded_step", result.stdout)


if __name__ == "__main__":
    unittest.main()

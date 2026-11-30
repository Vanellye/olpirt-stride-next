import pathlib, subprocess, sys, unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from artiq_readonly_probe import build_read_log_command

class ReadOnlyProbeTests(unittest.TestCase):
 def test_command_is_log_read_only(self):
  self.assertEqual(build_read_log_command('192.168.1.75'),['artiq_coremgmt','-D','192.168.1.75','log'])
 def test_invalid_host_rejected(self):
  with self.assertRaises(ValueError): build_read_log_command('not-an-ip')
 def test_default_mode_is_plan_only_without_guessing_host(self):
  result=subprocess.run([sys.executable,str(ROOT/'tools/artiq_readonly_probe.py')],capture_output=True,text=True,check=True)
  self.assertIn('no network connection made',result.stdout)
  self.assertIn('No target configured',result.stdout)
  self.assertNotIn('192.168.1.75',result.stdout)
 def test_read_mode_requires_explicit_host(self):
  result=subprocess.run([sys.executable,str(ROOT/'tools/artiq_readonly_probe.py'),'--read-log'],capture_output=True,text=True)
  self.assertEqual(result.returncode,2)
  self.assertIn('--host',result.stderr)

if __name__=='__main__': unittest.main()

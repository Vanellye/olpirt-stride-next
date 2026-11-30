import pathlib, subprocess, unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
SCRIPT=ROOT/'tools/termux_artiq_host.sh'
class TermuxHostHelperTests(unittest.TestCase):
 def test_check_mode_is_non_mutating(self):
  s=SCRIPT.read_text(); self.assertIn('--check)',s); self.assertIn('No packages installed and no network/device connection made.',s)
 def test_install_mode_uses_proot_distro_debian(self):
  s=SCRIPT.read_text(); self.assertIn('pkg install -y proot-distro',s); self.assertIn('proot-distro install debian',s)
 def test_no_artiq_cli_fabrication(self):
  s=SCRIPT.read_text(); self.assertNotIn('alias artiq_coremgmt',s); self.assertNotIn('function artiq_coremgmt',s)
 def test_script_has_explicit_mode_usage(self):
  s=SCRIPT.read_text(); self.assertIn('--check|--install-linux|--enter',s)
if __name__=='__main__': unittest.main()

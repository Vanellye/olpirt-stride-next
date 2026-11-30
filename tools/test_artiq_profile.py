import pathlib, unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
PROFILE=(ROOT/'docs/device-profiles/artiq-core-192-168-1-75.yaml').read_text()
CONTRACT=(ROOT/'docs/GYO_ARTIQ_CORE_192.168.1.75.md').read_text()
class ArtiqProfileDIGTests(unittest.TestCase):
 def test_target_identity_is_explicit(self):
  self.assertIn('host: 192.168.1.75',PROFILE)
  self.assertIn('device_id: core',PROFILE)
  self.assertIn('artiq.coredevice.core.Core',PROFILE)
 def test_unknown_led_mapping_is_not_guessed(self):
  self.assertIn('mapping_status: unresolved',PROFILE)
 def test_discovery_is_read_only_and_actions_gated(self):
  self.assertIn('discovery: read_only',PROFILE)
  self.assertIn('configuration_write: approval_required',PROFILE)
  self.assertIn('execute: explicit_approval_required',PROFILE)
 def test_destructive_capabilities_are_denied(self):
  for key in ('erase: denied','firmware_flash: denied','reboot: denied','unreviewed_write: denied'):
   self.assertIn(key,PROFILE)
 def test_no_automatic_activation(self):
  self.assertIn('automatic_activation: false',PROFILE)
  self.assertIn('strap_actuation: false',PROFILE)
 def test_source_sequence_is_not_execution_authorization(self):
  self.assertIn('No activation is authorized',CONTRACT)
if __name__=='__main__': unittest.main()

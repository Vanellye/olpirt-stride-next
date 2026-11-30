import json, pathlib, sys, unittest
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from artiq_profile import validate_profile, ProfileError
PROFILE=(ROOT/'docs/device-profiles/artiq-core-192-168-1-75.yaml').read_text()
JSON_PROFILE=json.loads((ROOT/'docs/device-profiles/artiq-core-192-168-1-75.json').read_text())
CONTRACT=(ROOT/'docs/GYO_ARTIQ_CORE_192.168.1.75.md').read_text()
class ArtiqProfileDIGTests(unittest.TestCase):
 def test_target_identity_is_explicit(self):
  self.assertIn('host: 192.168.1.75',PROFILE); self.assertIn('device_id: core',PROFILE); self.assertIn('artiq.coredevice.core.Core',PROFILE)
 def test_management_is_documented_read_only_interface(self):
  self.assertIn('utility: artiq_coremgmt',PROFILE); self.assertIn('port: 1380',PROFILE); self.assertIn('operation: log',PROFILE)
 def test_unknown_led_mapping_is_not_guessed(self): self.assertIn('mapping_status: unresolved',PROFILE)
 def test_discovery_is_read_only_and_actions_gated(self):
  self.assertIn('discovery: read_only',PROFILE); self.assertIn('configuration_write: approval_required',PROFILE); self.assertIn('execute: explicit_approval_required',PROFILE)
 def test_destructive_capabilities_are_denied(self):
  for key in ('erase: denied','firmware_flash: denied','reboot: denied','unreviewed_write: denied'): self.assertIn(key,PROFILE)
 def test_no_automatic_activation(self): self.assertIn('automatic_activation: false',PROFILE); self.assertIn('strap_actuation: false',PROFILE)
 def test_source_sequence_is_not_execution_authorization(self): self.assertIn('No activation is authorized',CONTRACT)
 def test_machine_profile_validates(self): self.assertIs(validate_profile(JSON_PROFILE),JSON_PROFILE)
 def test_validator_rejects_unreviewed_write(self):
  bad=json.loads(json.dumps(JSON_PROFILE)); bad['permissions']['unreviewed_write']='allowed'
  with self.assertRaises(ProfileError): validate_profile(bad)
 def test_validator_rejects_guessed_mapping(self):
  bad=json.loads(json.dumps(JSON_PROFILE)); bad['resources'][0]['mapping_status']='verified'
  with self.assertRaises(ProfileError): validate_profile(bad)
 def test_validator_rejects_automatic_activation(self):
  bad=json.loads(json.dumps(JSON_PROFILE)); bad['safety']['automatic_activation']=True
  with self.assertRaises(ProfileError): validate_profile(bad)
 def test_validator_rejects_management_write_mode(self):
  bad=json.loads(json.dumps(JSON_PROFILE)); bad['management']['operation']='config-write'
  with self.assertRaises(ProfileError): validate_profile(bad)
if __name__=='__main__': unittest.main()

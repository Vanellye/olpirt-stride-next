import copy
import json
import tempfile
import unittest

from pathlib import Path

from canis.settings import (
    COMPANIONS,
    SettingsError,
    defaults,
    migrate,
    migrate_file,
    save_atomic,
    validate,
)


class SettingsTests(unittest.TestCase):

    def test_all_companion_identities(self):
        for companion_id, name in COMPANIONS.items():
            self.assertEqual(
                defaults(companion_id)['companion']['name'], name
            )

    def test_privacy_is_opt_in(self):
        settings = defaults('CANIS-ORIG-0001')
        self.assertFalse(settings['privacy']['memory_consent'])
        self.assertFalse(settings['privacy']['analytics_consent'])
        self.assertEqual(settings['privacy']['retention_days'], 0)

    def test_behavior_is_disabled(self):
        settings = defaults('CANIS-ORIG-0001')
        self.assertFalse(settings['behavior']['autonomous_actions'])
        self.assertFalse(settings['behavior']['external_device_control'])

    def test_legacy_migration(self):
        old = {
            'version': 0,
            'companion_id': 'YARO-0001',
            'tone': 'calm',
            'text_scale': 1.25,
        }
        new = migrate(old)
        self.assertEqual(new['version'], 1)
        self.assertEqual(new['personality']['tone'], 'calm')
        self.assertEqual(new['accessibility']['text_scale'], 1.25)

    def test_migration_does_not_mutate_source(self):
        old = {'version': 0, 'companion_id': 'CANIS-ORIG-0002'}
        snapshot = copy.deepcopy(old)
        migrate(old)
        self.assertEqual(old, snapshot)

    def test_migration_is_idempotent(self):
        old = {'version': 0, 'companion_id': 'CANIS-ORIG-0001'}
        current = migrate(old)
        self.assertEqual(migrate(current), current)

    def test_unknown_companion_rejected(self):
        with self.assertRaises(SettingsError):
            defaults('UNKNOWN')

    def test_unknown_field_rejected(self):
        settings = defaults('CANIS-ORIG-0001')
        settings['unexpected'] = True
        with self.assertRaises(SettingsError):
            validate(settings)

    def test_invalid_scale_rejected(self):
        settings = defaults('CANIS-ORIG-0001')
        settings['accessibility']['text_scale'] = 5.0
        with self.assertRaises(SettingsError):
            validate(settings)

    def test_retention_requires_consent(self):
        settings = defaults('CANIS-ORIG-0001')
        settings['privacy']['retention_days'] = 30
        with self.assertRaises(SettingsError):
            validate(settings)

    def test_invalid_legacy_migration_preserves_file(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'settings.json'
            original = {'version': 0, 'companion_id': 'UNKNOWN'}
            raw = json.dumps(original)
            path.write_text(raw, encoding='utf-8')

            with self.assertRaises(SettingsError):
                migrate_file(path)

            self.assertEqual(path.read_text(encoding='utf-8'), raw)

    def test_atomic_save(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'settings.json'
            settings = defaults('CANIS-ORIG-0002')
            save_atomic(path, settings)
            self.assertEqual(json.loads(path.read_text()), settings)


if __name__ == '__main__':
    unittest.main()

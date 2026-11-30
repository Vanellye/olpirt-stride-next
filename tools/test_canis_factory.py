import tempfile
import unittest
from pathlib import Path

from canis.pets.factory import create_pet, save_draft


class FactoryTests(unittest.TestCase):
    def test_archetypes_keep_privacy_and_actions_disabled(self):
        for archetype in ("explorer", "guardian", "scholar", "friend"):
            draft = create_pet("Companion", archetype)
            self.assertEqual(draft.status, "pending_approval")
            self.assertFalse(draft.memory_consent)
            self.assertFalse(draft.analytics_consent)
            self.assertFalse(draft.autonomous_actions)
            self.assertFalse(draft.external_device_control)

    def test_invalid_name_and_archetype_rejected(self):
        with self.assertRaises(ValueError):
            create_pet(" ", "explorer")
        with self.assertRaises(ValueError):
            create_pet("Nova", "unknown")

    def test_save_draft_isolated(self):
        with tempfile.TemporaryDirectory() as directory:
            draft = create_pet("Nova", "explorer")
            path = save_draft(draft, directory)
            self.assertTrue(path.exists())
            self.assertEqual(list(Path(directory).glob("*.json")), [path])


if __name__ == "__main__":
    unittest.main()

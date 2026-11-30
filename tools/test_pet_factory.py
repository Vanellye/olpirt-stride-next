import json
import tempfile
import unittest

from pathlib import Path

from pet_factory import (
    create_pet,
    save_draft,
    validate_directory,
    validate_draft,
)


class PetFactoryTests(unittest.TestCase):

    def test_create_companion(self):
        pet = create_pet('Nova', 'explorer')
        self.assertEqual(pet.name, 'Nova')
        self.assertEqual(pet.status, 'pending_approval')

    def test_all_archetypes(self):
        for archetype in ('explorer', 'guardian', 'scholar', 'friend'):
            self.assertEqual(
                create_pet('Test', archetype).archetype,
                archetype,
            )

    def test_unknown_archetype_rejected(self):
        with self.assertRaises(ValueError):
            create_pet('Nova', 'unknown')

    def test_empty_name_rejected(self):
        with self.assertRaises(ValueError):
            create_pet('', 'friend')

    def test_privacy_defaults(self):
        pet = create_pet('Moss', 'friend')
        self.assertFalse(pet.memory_consent)
        self.assertFalse(pet.analytics_consent)

    def test_device_controls_disabled(self):
        pet = create_pet('Nova', 'explorer')
        self.assertFalse(pet.autonomous_actions)
        self.assertFalse(pet.external_device_control)

    def test_unique_ids(self):
        self.assertNotEqual(
            create_pet('Nova', 'explorer').draft_id,
            create_pet('Nova', 'explorer').draft_id,
        )

    def test_atomic_persistence(self):
        with tempfile.TemporaryDirectory() as directory:
            pet = create_pet('Sage', 'scholar')
            path = save_draft(pet, directory)
            self.assertTrue(path.exists())
            self.assertEqual(
                json.loads(path.read_text())['name'],
                'Sage',
            )

    def test_unknown_fields_rejected(self):
        pet = create_pet('Nova', 'explorer')
        data = pet.__dict__.copy()
        data['unexpected'] = True
        with self.assertRaises(ValueError):
            validate_draft(data)

    def test_existing_directory_validation(self):
        with tempfile.TemporaryDirectory() as directory:
            save_draft(create_pet('Nova', 'explorer'), directory)
            self.assertEqual(len(validate_directory(directory)), 1)


if __name__ == '__main__':
    unittest.main()

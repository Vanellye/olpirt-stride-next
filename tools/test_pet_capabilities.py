"""Integrity tests for the additive 41-PET capability registry."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CAPABILITIES = json.loads((ROOT / "canis/pets/pet_capabilities.json").read_text(encoding="utf-8"))
SOURCE = json.loads((ROOT / "canis/pets/genesis38/registry.json").read_text(encoding="utf-8"))

class PetCapabilitiesTests(unittest.TestCase):
    def test_total_and_unique_ids(self):
        pets = CAPABILITIES["pets"]
        ids = [pet["id"] for pet in pets]
        self.assertEqual(CAPABILITIES["pet_count"], 41)
        self.assertEqual(len(pets), 41)
        self.assertEqual(len(ids), len(set(ids)))

    def test_all_genesis_source_fields_are_preserved(self):
        by_id = {pet["id"]: pet for pet in CAPABILITIES["pets"]}
        for source_pet in SOURCE["pets"]:
            updated = by_id[source_pet["id"]]
            for key, value in source_pet.items():
                self.assertEqual(updated[key], value, f"source field changed: {source_pet['id']}:{key}")

    def test_all_profiles_have_additive_role_metadata(self):
        for pet in CAPABILITIES["pets"]:
            self.assertTrue(pet["role"])
            self.assertTrue(pet["capabilities"])
            self.assertTrue(pet["spaces"])
            self.assertEqual(pet["execution"]["mode"], "prompt_scoped")
            self.assertFalse(pet["execution"]["background_between_prompts"])
            self.assertFalse(pet["execution"]["external_actions"])
            self.assertFalse(pet["execution"]["persistent_memory"])

    def test_exact_original_companions_are_present(self):
        ids = {pet["id"] for pet in CAPABILITIES["pets"]}
        self.assertTrue({"YARO-0001", "CANIS-ORIG-0001", "CANIS-ORIG-0002"}.issubset(ids))

    def test_spaces_are_known(self):
        known = {space["id"] for space in CAPABILITIES["spaces"]}
        for pet in CAPABILITIES["pets"]:
            self.assertTrue(set(pet["spaces"]).issubset(known))

if __name__ == "__main__":
    unittest.main()

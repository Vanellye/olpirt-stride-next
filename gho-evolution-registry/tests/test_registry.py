import json
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "registry"
SEEDS = ROOT / "experiments" / "vocabulary" / "seed-concepts.json"


class RegistryCompatibilityTests(unittest.TestCase):
    def test_three_specification_streams_are_separate(self):
        specs = {
            "encoding": ROOT / "encoding" / "SPEC.md",
            "literary": ROOT / "literary" / "SPEC.md",
            "programming": ROOT / "programming" / "SPEC.md",
        }
        for stream, path in specs.items():
            self.assertTrue(path.is_file(), f"Missing {stream} specification")
            content = path.read_text(encoding="utf-8")
            self.assertIn("Version" if stream != "encoding" else "Baseline", content)

    def test_version_streams_are_independent(self):
        encoding = (ROOT / "encoding" / "SPEC.md").read_text(encoding="utf-8")
        literary = (ROOT / "literary" / "SPEC.md").read_text(encoding="utf-8")
        programming = (ROOT / "programming" / "SPEC.md").read_text(encoding="utf-8")
        self.assertIn("Ɣơ/1", encoding)
        self.assertIn("Ɣơ-LIT 0.1.0", literary)
        self.assertIn("Ɣơ-LANG 0.1.0", programming)

    def test_vocabulary_ids_are_unique_and_forms_are_not_fabricated(self):
        records = json.loads(SEEDS.read_text(encoding="utf-8"))
        ids = [record["id"] for record in records]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertTrue(all(re.fullmatch(r"G-LIT-\d{3,}", item) for item in ids))
        for record in records:
            self.assertEqual(record["status"], "proposed")
            self.assertEqual(record["form_state"], "concept-only")
            self.assertIsNone(record["headword"])
            self.assertIsNone(record["pronunciation"])

    def test_vocabulary_relations_resolve(self):
        records = json.loads(SEEDS.read_text(encoding="utf-8"))
        known = {record["id"] for record in records}
        for record in records:
            for relation in record["relations"]:
                self.assertIn(relation, known, f"{record['id']} has unknown relation {relation}")

    def test_lifecycle_is_documented(self):
        policy = (REGISTRY / "evolution-policy.md").read_text(encoding="utf-8")
        for state in ("proposed", "experimental", "reviewed", "adopted",
                      "historical", "deprecated", "reintroduced"):
            self.assertIn(state, policy)

    def test_og_profiles_are_explicit_and_distinct(self):
        readme = (ROOT / "README.md").read_text(encoding="utf-8")
        for profile in ("og-encoded", "og-literary", "og-program", "og-reference"):
            self.assertIn(profile, readme)
        self.assertIn("Extension alone is insufficient", readme)

    def test_encoding_mapping_is_not_claimed_without_golden_fixtures(self):
        spec = (ROOT / "encoding" / "SPEC.md").read_text(encoding="utf-8")
        self.assertIn("11-bit", spec)
        self.assertIn("text codebook", spec)
        self.assertIn("not recovered", spec)


if __name__ == "__main__":
    unittest.main()

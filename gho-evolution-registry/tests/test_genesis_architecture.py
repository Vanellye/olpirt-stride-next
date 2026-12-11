import json
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "encoding"))
sys.path.insert(0, str(ROOT / "encoding" / "profiles"))

from profile_selection import PROFILES, ProfileSelectionError, resolve_profile
from byte_pair_8 import ByteProfileError, byte_to_token, token_to_byte


class GenesisArchitectureTests(unittest.TestCase):
    def test_architecture_has_three_streams_eleven_principles_and_33_cells(self):
        path = ROOT / "genesis-1-3-11" / "architecture-33.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        self.assertEqual(len(data["streams"]), 3)
        self.assertEqual(len(data["principles"]), 11)
        self.assertEqual(len(data["cells"]), 33)
        self.assertEqual(len({cell["id"] for cell in data["cells"]}), 33)
        for stream in ("Ɣơ-ENC", "Ɣơ-LIT", "Ɣơ-LANG"):
            cells = [cell for cell in data["cells"] if cell["stream"] == stream]
            self.assertEqual(len(cells), 11)

    def test_architecture_is_explicitly_non_normative(self):
        data = json.loads((ROOT / "genesis-1-3-11" / "architecture-33.json").read_text(encoding="utf-8"))
        self.assertEqual(data["status"], "draft-non-normative")
        self.assertIn("The 8-bit and 11-bit definitions remain separate profiles.", data["invariants"])

    def test_provenance_preserves_conflict_and_hashes(self):
        path = ROOT / "genesis-1-3-11" / "provenance.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        self.assertEqual(data["status"], "disputed-unresolved")
        self.assertGreaterEqual(len(data["observations"]), 4)
        for record in data["observations"]:
            self.assertRegex(record["blob_sha"], r"^[0-9a-f]{40}$")
            self.assertTrue(record["repository"])
            self.assertTrue(record["branch"])
            self.assertTrue(record["source_file"])
        profiles = {item["profile_id"] for item in data["observations"]}
        self.assertIn("gho-byte-pair-8", profiles)
        self.assertIn("gho-bit-unit-11", profiles)
        self.assertTrue(data["unresolved"])

    def test_profile_selection_requires_explicit_known_profile(self):
        for profile in PROFILES:
            self.assertEqual(resolve_profile(profile), profile)
        for profile in (None, "", "og-unknown", "Ɣơ/1:"):
            with self.subTest(profile=profile), self.assertRaises(ProfileSelectionError):
                resolve_profile(profile)

    def test_profile_selection_rejects_non_string(self):
        with self.assertRaises(ProfileSelectionError):
            resolve_profile(11)


class HistoricalBytePairProfileTests(unittest.TestCase):
    def test_all_256_values_round_trip(self):
        for value in range(256):
            with self.subTest(value=value):
                token = byte_to_token(value)
                self.assertEqual(len(token), 2)
                self.assertEqual(token_to_byte(token), value)

    def test_historical_reference_vectors(self):
        vectors = {
            0x00: "ab",
            0x01: "ac",
            0x0F: "av",
            0x10: "eb",
            0x41: "uc",
            0x80: "ūb",
            0xAB: "ĕp",
            0xFF: "æv",
        }
        for value, token in vectors.items():
            with self.subTest(value=value):
                self.assertEqual(byte_to_token(value), token)
                self.assertEqual(token_to_byte(token), value)

    def test_rejects_invalid_values_and_tokens(self):
        for value in (-1, 256, 1.0, "1", None, True):
            with self.subTest(value=value), self.assertRaises(ByteProfileError):
                byte_to_token(value)
        for token in ("", "a", "abc", "ab", "aA", "zz"):
            if token == "ab":
                continue
            with self.subTest(token=token), self.assertRaises(ByteProfileError):
                token_to_byte(token)


if __name__ == "__main__":
    unittest.main()

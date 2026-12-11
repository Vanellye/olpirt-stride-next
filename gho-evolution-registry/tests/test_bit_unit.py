import json
import pathlib
import sys
import unittest
ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "encoding"))
from bit_unit import EncodingError, decode_unit, encode_unit, MAX_VALUE, UNIT_BITS
FIXTURES = ROOT / "encoding" / "fixtures" / "bit-unit-v0.1.json"

class BitUnitRoundTripTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(FIXTURES.read_text(encoding="utf-8"))
    def test_all_2048_values_round_trip(self):
        for value in range(MAX_VALUE + 1):
            with self.subTest(value=value):
                encoded = encode_unit(value)
                self.assertEqual(len(encoded), UNIT_BITS)
                self.assertEqual(decode_unit(encoded), value)
    def test_primitive_vectors(self):
        for item in self.data["vectors"]:
            with self.subTest(value=item["value"]):
                self.assertEqual(format(item["value"], "011b"), item["binary"])
                self.assertEqual(encode_unit(item["value"]), item["symbols"])
                self.assertEqual(decode_unit(item["symbols"]), item["value"])
    def test_msb_first(self):
        self.assertEqual(encode_unit(1), "aaaaaaaaaac")
        self.assertEqual(encode_unit(1024), "caaaaaaaaaa")
    def test_rejects_invalid_values(self):
        for value in (-1, 2048, 1.0, "1", None, True, False):
            with self.subTest(value=value), self.assertRaises(EncodingError):
                encode_unit(value)
    def test_rejects_invalid_symbols(self):
        for value in ("", "a" * 10, "a" * 12, "a" * 10 + "b", "A" * 11):
            with self.subTest(value=value), self.assertRaises(EncodingError):
                decode_unit(value)

if __name__ == "__main__":
    unittest.main()

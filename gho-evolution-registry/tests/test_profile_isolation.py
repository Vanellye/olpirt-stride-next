import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "encoding"))
sys.path.insert(0, str(ROOT / "encoding" / "profiles"))

from bit_unit import EncodingError, decode_unit, encode_unit
from byte_pair_8 import ByteProfileError, byte_to_token, token_to_byte


class CrossProfileIsolationTests(unittest.TestCase):
    def test_byte_pair_tokens_are_not_11_bit_units(self):
        for value in (0x00, 0x01, 0x41, 0xFF):
            token = byte_to_token(value)
            with self.subTest(value=value):
                with self.assertRaises(EncodingError):
                    decode_unit(token)

    def test_11_bit_units_are_not_byte_pair_tokens(self):
        for value in (0, 1, 1024, 2047):
            symbols = encode_unit(value)
            with self.subTest(value=value):
                with self.assertRaises(ByteProfileError):
                    token_to_byte(symbols)

    def test_profile_prefix_is_not_a_decoder_selection(self):
        # The selector accepts profile IDs only, never a wire prefix.
        from profile_selection import ProfileSelectionError, resolve_profile
        with self.assertRaises(ProfileSelectionError):
            resolve_profile("Ɣơ/1:")

    def test_each_primitive_round_trips_only_in_its_own_profile(self):
        for byte_value in range(256):
            self.assertEqual(token_to_byte(byte_to_token(byte_value)), byte_value)
        for unit_value in range(2048):
            self.assertEqual(decode_unit(encode_unit(unit_value)), unit_value)


if __name__ == "__main__":
    unittest.main()

"""Reference implementation of the historical 8-bit byte-pair profile.

This module preserves a profile found in Vanellye/-; it does not declare that
profile canonical or merge it with the separate 11-bit numeric primitive.
"""
VOWELS = ("a", "e", "i", "o", "u", "y", "ā", "ē",
          "ū", "ă", "ĕ", "ĭ", "ŏ", "ŭ", "ơ", "æ")
CONSONANTS = ("b", "c", "d", "f", "g", "h", "j", "k",
              "l", "m", "n", "p", "r", "s", "t", "v")
PROFILE_ID = "gho-byte-pair-8"
AUTHORITY_STATUS = "historical-reference; canonical authority disputed"


class ByteProfileError(ValueError):
    """Invalid byte value or token for the reference profile."""


def byte_to_token(value):
    if isinstance(value, bool) or not isinstance(value, int) or not 0 <= value <= 255:
        raise ByteProfileError("byte value must be an integer from 0 through 255")
    return VOWELS[value >> 4] + CONSONANTS[value & 0x0F]


def token_to_byte(token):
    if not isinstance(token, str) or len(token) != 2:
        raise ByteProfileError("byte token must contain exactly two Unicode code points")
    try:
        high = VOWELS.index(token[0])
        low = CONSONANTS.index(token[1])
    except ValueError as exc:
        raise ByteProfileError("token contains a symbol outside the profile inventory") from exc
    return (high << 4) | low

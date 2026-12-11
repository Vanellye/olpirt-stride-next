"""Ɣơ/1 11-bit code-unit primitive; not a complete text codec."""
BIT_ZERO = "a"
BIT_ONE = "c"
UNIT_BITS = 11
MAX_VALUE = (1 << UNIT_BITS) - 1

class EncodingError(ValueError):
    pass

def encode_unit(value: int) -> str:
    if isinstance(value, bool) or not isinstance(value, int):
        raise EncodingError("code unit must be an integer")
    if not 0 <= value <= MAX_VALUE:
        raise EncodingError("code unit out of range: expected 0..2047")
    return "".join(BIT_ONE if bit == "1" else BIT_ZERO for bit in format(value, "011b"))

def decode_unit(symbols: str) -> int:
    if not isinstance(symbols, str):
        raise EncodingError("encoded code unit must be text")
    if len(symbols) != UNIT_BITS:
        raise EncodingError("code unit must contain exactly 11 symbols")
    if any(ch not in (BIT_ZERO, BIT_ONE) for ch in symbols):
        raise EncodingError("code unit accepts only a and c")
    return int("".join("1" if ch == BIT_ONE else "0" for ch in symbols), 2)

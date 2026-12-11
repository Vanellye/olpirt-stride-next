# Ɣơ Encoding Specification

**Stream:** Encoding  
**Baseline:** Ɣơ/1 (also recorded as ŬŦP-1 in the draft history)  
**Status:** partial primitive recovered; complete text mapping and framing unresolved

## Recovered draft facts

The historical record supports an 11-bit custom encoding, not an 8-bit encoding. Each code unit is an unsigned value from 0 through 2047, written most-significant-bit first. The bit symbols are `a = 0` and `c = 1`. The visible version prefix is `Ɣơ/1:`. Lossless decoding is required.

`bit_unit.py` implements only the 11-bit numeric primitive: one integer maps to exactly 11 `a`/`c` symbols. It does not encode arbitrary text or add the version prefix.

## Explicitly unresolved

The complete text codebook, reserved ranges, text/control assignments, escape rules, payload framing, exact header placement, and original encoded-text golden fixtures were not recovered. Therefore full Ɣơ/1 text encoding and decoding cannot yet be claimed.

The earlier high-nibble-vowel/low-nibble-consonant interpretation was an assistant-generated proposal, not the authoritative encoding; it is withdrawn. Other contradictory sample symbol-pair assignments are also non-normative. `fixtures/bit-unit-v0.1.json` contains derived test vectors for the 11-bit primitive only, not original text fixtures.

## Preservation rule

Do not change the recovered 11-bit width, range, MSB-first order, or `a`/`c` bit convention in place. Any future text-codebook or framing proposal must be separately reviewed and versioned. Do not invent assignments to make compatibility tests pass.

## Primitive tests

Run `python3 -m unittest discover -s gho-evolution-registry/tests -p 'test_*.py' -v`.

The bit-unit suite exhaustively tests all 2048 values, fixed-width output, MSB-first orientation, known primitive vectors, and malformed-input rejection. This is primitive conformance, not full text-codec compatibility.

## Version history

- **Ɣơ/1 / ŬŦP-1 draft:** 11-bit primitive convention recovered; text codebook and payload serialization remain unresolved.
- **Registry 0.1.1:** adds a tested primitive codec and withdraws the unsupported nibble-pair interpretation.

# AVS Evidence Ledger

Append-only JSON Lines. Each record contains `event` (EvidenceRecord), `previous_hash` (64 zeroes for the first record), and `record_hash` (SHA-256 of canonical JSON for `{event, previous_hash}`, sorted keys and no insignificant whitespace). The verifier checks chain continuity, hashes, required fields and result vocabulary. Integrity does not prove truth. Missing or empty ledger is NO_EVIDENCE_RECORDS, never a passing audit. Do not fabricate evidence.

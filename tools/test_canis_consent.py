import json
import tempfile
import unittest
from pathlib import Path

from canis.consent import ConsentLedgerError, record_event, verify_ledger

EVENT = {
    "event_id": "test-consent-001",
    "companion_id": "CANIS-ORIG-0001",
    "category": "memory",
    "decision": "granted",
    "policy_version": 1,
    "recorded_at": "2026-11-30T00:00:00Z",
}


class ConsentLedgerTests(unittest.TestCase):
    def test_append_and_verify(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "consent.jsonl"
            result = record_event(path, EVENT)
            self.assertEqual(result["status"], "recorded")
            self.assertEqual(verify_ledger(path)[0]["event"], EVENT)

    def test_identical_retry_is_idempotent(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "consent.jsonl"
            record_event(path, EVENT)
            self.assertEqual(record_event(path, EVENT)["status"], "duplicate")
            self.assertEqual(len(verify_ledger(path)), 1)

    def test_event_id_collision_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "consent.jsonl"
            record_event(path, EVENT)
            changed = dict(EVENT, decision="revoked")
            with self.assertRaises(ConsentLedgerError):
                record_event(path, changed)

    def test_unknown_companion_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaises(ConsentLedgerError):
                record_event(Path(directory) / "ledger.jsonl", dict(EVENT, companion_id="UNKNOWN"))

    def test_unknown_field_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaises(ConsentLedgerError):
                record_event(Path(directory) / "ledger.jsonl", dict(EVENT, extra=True))

    def test_tampering_detected(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "consent.jsonl"
            record_event(path, EVENT)
            record = json.loads(path.read_text())
            record["event"]["decision"] = "revoked"
            path.write_text(json.dumps(record) + "\n")
            with self.assertRaises(ConsentLedgerError):
                verify_ledger(path)

    def test_missing_ledger_is_empty(self):
        with tempfile.TemporaryDirectory() as directory:
            self.assertEqual(verify_ledger(Path(directory) / "missing.jsonl"), [])


if __name__ == "__main__":
    unittest.main()

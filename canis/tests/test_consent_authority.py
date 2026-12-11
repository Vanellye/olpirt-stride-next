import json
import tempfile
import unittest
from pathlib import Path

from canis.consent import (
    ConsentLedgerError,
    has_active_grant,
    record_event,
    verify_ledger,
)


class ConsentAuthorityTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.ledger = Path(self.temp.name) / "consent.jsonl"

    def tearDown(self):
        self.temp.cleanup()

    def event(self, event_id, category, decision):
        return {
            "event_id": event_id,
            "companion_id": "YARO-0001",
            "category": category,
            "decision": decision,
            "policy_version": 1,
            "recorded_at": "2026-12-11T00:00:00Z",
        }

    def test_missing_ledger_denies(self):
        self.assertFalse(has_active_grant(self.ledger, "YARO-0001", "memory"))

    def test_latest_grant_is_scoped_to_companion_and_category(self):
        record_event(self.ledger, self.event("memory-grant", "memory", "granted"))
        record_event(self.ledger, self.event("provider-grant", "external_provider", "granted"))
        self.assertTrue(has_active_grant(self.ledger, "YARO-0001", "memory"))
        self.assertTrue(has_active_grant(self.ledger, "YARO-0001", "external_provider"))
        self.assertFalse(has_active_grant(self.ledger, "CANIS-ORIG-0001", "memory"))

    def test_revocation_supersedes_prior_grant(self):
        record_event(self.ledger, self.event("grant-1", "memory", "granted"))
        record_event(self.ledger, self.event("revoke-1", "memory", "revoked"))
        self.assertFalse(has_active_grant(self.ledger, "YARO-0001", "memory"))

    def test_ledger_tampering_fails_closed(self):
        record_event(self.ledger, self.event("grant-1", "external_provider", "granted"))
        record = json.loads(self.ledger.read_text(encoding="utf-8"))
        record["event"]["decision"] = "revoked"
        self.ledger.write_text(json.dumps(record) + "\n", encoding="utf-8")
        with self.assertRaises(ConsentLedgerError):
            has_active_grant(self.ledger, "YARO-0001", "external_provider")

    def test_unknown_category_is_rejected(self):
        with self.assertRaises(ConsentLedgerError):
            has_active_grant(self.ledger, "YARO-0001", "unrelated-purpose")


if __name__ == "__main__":
    unittest.main()

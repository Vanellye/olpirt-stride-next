"""Record a supplied CANIS consent event outside the repository.

Usage:
  cat event.json | python3 tools/record_consent_event.py
  CANIS_CONSENT_LEDGER=/secure/path/consent.jsonl python3 tools/record_consent_event.py < event.json
"""
import json
import os
from pathlib import Path
import sys

from canis.consent import record_event, verify_ledger

def main():
    try:
        event = json.load(sys.stdin)
        ledger = Path(os.environ.get(
            "CANIS_CONSENT_LEDGER",
            str(Path.home() / ".local" / "state" / "canis" / "consent.jsonl"),
        ))
        result = record_event(ledger, event)
        verified = verify_ledger(ledger)
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2
    record = result["record"]
    print(f"status={result['status']}")
    print(f"ledger={ledger}")
    print(f"event_id={record['event']['event_id']}")
    print(f"event_hash={record['event_hash']}")
    print(f"verified_records={len(verified)}")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())

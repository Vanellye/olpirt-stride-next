"""Command line entry points for the guarded ERIA Nexus adapter."""
from __future__ import annotations

import argparse
import json
import sys

from .core import AdapterError, load_manifest, nexus_account_check, validate_manifest


def main() -> int:
    parser = argparse.ArgumentParser(description="ERIA guarded Quantinuum Nexus adapter")
    sub = parser.add_subparsers(dest="command", required=True)
    validate = sub.add_parser("validate", help="validate a non-submitted manifest")
    validate.add_argument("manifest")
    sub.add_parser("account-check", help="read authenticated Nexus quota metadata only")
    args = parser.parse_args()

    try:
        if args.command == "validate":
            manifest = load_manifest(args.manifest)
            print(json.dumps({
                "valid": True,
                "manifestSha256": validate_manifest(manifest),
                "execution": "not_submitted",
                "submissionEnabled": False,
            }, indent=2))
        else:
            print(json.dumps(nexus_account_check(), indent=2))
    except AdapterError as exc:
        print(json.dumps({"valid": False, "error": str(exc)}), file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

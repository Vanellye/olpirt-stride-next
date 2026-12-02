#!/usr/bin/env python3
"""Read-only QICK board discovery. This script never starts a tProcessor program."""

import argparse
import json
import sys


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--bitfile", required=True,
                        help="Board- and firmware-matched QICK bitstream")
    args = parser.parse_args()

    try:
        from qick import QickSoc
    except ImportError as exc:
        print(json.dumps({
            "target_id": "qick-zcu216",
            "status": "unavailable",
            "reason": "QICK SDK is not installed on this RFSoC host",
            "detail": str(exc),
        }))
        return 2

    try:
        # QickSoc initialization discovers board firmware/configuration.
        # Deliberately do not load programs, start tProc, or drive DAC outputs.
        soc = QickSoc(args.bitfile)
        summary = str(soc)
        print(json.dumps({
            "target_id": "qick-zcu216",
            "status": "connected",
            "probe_mode": "read-only",
            "board_summary": summary,
            "program_loaded": False,
            "tproc_started": False,
            "rf_output_requested": False,
        }))
        return 0
    except Exception as exc:  # report driver/firmware/connection failure
        print(json.dumps({
            "target_id": "qick-zcu216",
            "status": "probe_failed",
            "reason": str(exc),
        }))
        return 1


if __name__ == "__main__":
    sys.exit(main())

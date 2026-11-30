"""Safe ARTIQ read-only probe helper; never guesses a target host."""
import argparse
import ipaddress
import shutil
import subprocess
import sys

def build_read_log_command(host, executable="artiq_coremgmt"):
    ipaddress.ip_address(host)
    return [executable, "-D", host, "log"]

def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default=None, help="verified ARTIQ host IP; required for a connection")
    parser.add_argument("--read-log", action="store_true", help="connect and retrieve the core log; read-only")
    parser.add_argument("--timeout", type=float, default=8.0)
    args = parser.parse_args(argv)

    if not args.host:
        if args.read_log:
            parser.error("--host must identify a verified ARTIQ target")
        print("PLAN ONLY — no network connection made.")
        print("No target configured; supply --host with the verified lab host IP.")
        print("A connection additionally requires --read-log.")
        return 0

    try:
        command = build_read_log_command(args.host)
    except ValueError as exc:
        parser.error(str(exc))

    if not args.read_log:
        print("PLAN ONLY — no network connection made.")
        print("Explicit read-only command:", " ".join(command))
        print("Review the target, then add --read-log to connect.")
        return 0

    executable = shutil.which(command[0])
    if executable is None:
        print("ERROR: artiq_coremgmt is not installed or not on PATH.", file=sys.stderr)
        return 2
    command[0] = executable
    try:
        result = subprocess.run(command, check=False, capture_output=True, text=True, timeout=args.timeout)
    except subprocess.TimeoutExpired:
        print(f"ERROR: read-only log request timed out after {args.timeout}s.", file=sys.stderr)
        return 3
    if result.stdout:
        print(result.stdout, end="")
    if result.stderr:
        print(result.stderr, end="", file=sys.stderr)
    return result.returncode

if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT/tools/ucds"
echo '=== UCDS DIG: Go tests ==='
go test ./...
echo '=== UCDS DIG: matrix/contracts validation ==='
go run . validate -root "$ROOT"
echo '=== UCDS DIG: complete ==='

# UCDS DIG / AVS verifier

Standard-library-only Go verifier. From repository root run `bash tools/ucds/dig.sh` to run Go tests and validate all matrices, division manifests, registry and eight contract definitions. The command is read-only.

Run `cd tools/ucds && go run . verify-ledger -ledger ../../governance/evidence/ledger.jsonl` to verify an AVS SHA-256 evidence chain. Missing/empty ledger returns NO_EVIDENCE_RECORDS. Hash integrity is not proof of a claim.

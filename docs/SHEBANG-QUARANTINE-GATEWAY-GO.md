# Gateway Go Shebang Quarantine

**Status:** SOURCE-LEVEL QUARANTINE ON AUDIT BRANCH  
**Repository:** `Vanellye/olpirt-stride-next`  
**Base source ref:** `feature/vortex-ethics-gateway-contracts-20261212`  
**Source commit inspected:** `96d1aec6fc21022ffcd34afee6d55d5f3bda9a93`

## Preserved source

The original `gateway-go/dig.sh` is preserved in Git history at the source commit above, original Git blob SHA:

`29b4b4e356035ba4cf1f8bfdd34e24143def7249`

The original script was not executed during this review. It ran Go tests and a build, launched the gateway binary, and sent HTTP requests to `127.0.0.1:8080`. The Go server source binds to `:8080` (all container interfaces). The Compose file publishes host port 8080 on `127.0.0.1`, but the standalone smoke script starts the binary directly rather than using that Compose port binding. That means running the script on a networked host could expose the listener on host interfaces depending on the host firewall and routing.

## Quarantine change

On this audit branch, `gateway-go/dig.sh` has been replaced with a fail-closed stub that prints a quarantine notice and exits nonzero. The original bytes remain retrievable from the preserved source commit and Git history. No server process was started or stopped by this change.

## Scope boundary

This is the adjacent Vortex/CANIS companion gateway, not a confirmed Gate C runtime. The inspected Vercel deployment for the related source commit was a READY preview with no production target; Vercel project routing rules returned empty. No active remote host, container, reverse-proxy route, or production service was verified.

This source-level change applies only if this audit branch is reviewed and merged into the named feature branch. It does not affect other branches, deployments, forks, clones, or already-running processes.

## Release conditions

Do not restore the smoke test until a replacement harness:
- binds only to an explicitly approved local interface;
- uses an isolated test container or equivalent boundary;
- uses non-sensitive fixtures;
- has a bounded lifetime and reliable cleanup;
- has an independent review and owner approval.

No Gate C credential, route, handshake, or approval is reused.

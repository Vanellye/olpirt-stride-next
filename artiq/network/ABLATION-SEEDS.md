# OTI Ablation, Seed/Wool and Termux Adapters

## Meaning of ablation
Ablation removes obsolete dependency edges and blockers from the active runtime. It does not erase source history or destroy potentially useful material. This implementation uses non-destructive inventory and copy-based harvesting.

## Seed and wool pipeline
- Only explicit `--root` directories are scanned.
- Source files are never modified or executed.
- Symlinks, Git internals, dependency/build caches, sensitive-name matches, unapproved extensions, and oversized files are skipped.
- Eligible files are copied into a content-addressed object store.
- `wool-manifest.json` records source root, relative path, SHA-256 digest, size, classification and non-execution status.
- Verification re-hashes every stored object before downstream use.
- The manifest is a provenance index; it does not certify that harvested code is safe.

## Termux adapter attachment
Adapters are declared in a local `oti-adapters.json` manifest. Each entry pins an absolute executable, absolute entry path, runtime, arguments and SHA-256 digest. Execution requires both `approved: true` in the reviewed local manifest and an explicit `--approve` invocation. The runner uses argument arrays with `shell:false`, a minimal environment, and no automatic discovery or execution.

Supported runtime identifiers in this initial adapter contract: `node` and `bash`. This is not a sandbox. Approved code can still exercise the permissions of the Termux app. Never approve untrusted source; keep adapters in Termux-private storage.

## Commands

```sh
node tools/oti-seeds.mjs harvest --root "$HOME/olpirt-stride-next" --store "$HOME/.oti/seeds"
node tools/oti-seeds.mjs verify --store "$HOME/.oti/seeds"
node tools/oti-seeds.mjs adapters --manifest "$HOME/.oti/oti-adapters.json"
node tools/oti-seeds.mjs run --manifest "$HOME/.oti/oti-adapters.json" --id <id> --approve
```

Do not harvest the whole home directory by default. Select project roots. The seed store must be outside every source root.

## Background operation
For long-running adapters, use Termux:Boot or termux-services only after local review. This branch does not silently install boot hooks, create persistent services, or enable autostart. A future service wrapper must pin the adapter digest, run as the Termux app user, expose a stop/status control, and keep logs under a private directory. No root is required.

## Validation
```sh
node --check artiq/network/oti-seed-wool.mjs
node --check artiq/network/oti-adapters.mjs
node --check tools/oti-seeds.mjs
node --test tools/test_oti_seed_adapters.mjs
```

# Genesis38 38-agent integration plan — 2026-12-06

## Source lineage
- Genesis38 Android/WebView app: `Vanellye/olpirt-stride-next`, base `feature/genesis38-independent-agents`.
- CANIS Alpha / Sett Gateway native runtime: `feature/cmake-canis-foundation`.
- DIG Termux verification runner and transient MCP staging gateway: `Vanellye/CodEXgen`, `feature/dig-mcp-compat-recovery`.
- Quantinuum client bridge: existing `quantinuum-bridge.js`; provider credentials remain in the user-controlled broker.

## Agent behavior change
Creature identity, species, family, personality traits and specialty shape voice and perspective only. They must never be used as a reason to reject or avoid a prompt. Every agent should attempt a constructive response. Where a request exceeds a tool, permission, evidence, or safety boundary, it should explain the limitation and continue with useful analysis, a plan, a simulation, or a safe alternative. Identity is not an authorization system.

## 38-agent council
- All 38 registry creatures can be included in one collaboration round.
- The active creature's already-generated answer is reused; the other 37 are dispatched through a bounded worker pool.
- Default inference concurrency is 6; configurable from 1–38. This avoids launching 38 heavyweight local inference requests simultaneously on a phone while retaining all 38 participants in the same round.
- Each result is isolated, errors are collected rather than aborting the council, and the round reports completed/failed counts.

## Compute and quantum capability boundary
- Local CPU/GPU and classical parallel compute are local execution options subject to host support.
- Quantinuum emulator and hardware use the existing broker bridge.
- Hardware jobs require provider authentication, account entitlement, explicit in-app approval, and broker-side cost/shot limits. Agent output may propose a job; it cannot silently submit a billable job or claim a run occurred.
- The current bridge accepts pytket JSON; Guppy remains disabled in the existing UI.
- The current orchestrator is classical software coordination, not a quantum algorithm or QPU execution.

## DIG / CANIS integration
- DIG's Termux runner remains the source verification path; the MCP gateway remains transient dry-run staging only.
- CANIS Alpha remains the native companion/provider/memory contract. Provider and memory consent remain opt-in.
- The Android app's 38-creature registry and CANIS's starter registry are distinct; integration must preserve all Genesis38 IDs and the three original CANIS IDs without overwriting either registry.

## Build gates
1. Confirm app assets and native source are from the selected source commits.
2. Run JavaScript syntax and unit tests for the council and existing assets.
3. Run DIG Termux verification on the feature branch.
4. Run CANIS CMake/CTest and Go cgo gateway tests on a supported host.
5. Run Android Gradle assembleDebug, lint, manifest/package inspection, and install test on the Fold7/API target.
6. Verify local inference, 38-agent round, partial provider failure, offline fallback, emulator broker, and hardware approval gate.
7. Produce a newly built APK with modern APK signing and publish its SHA-256 plus test report.

## Known limitations before release
This commit adds the 38-agent council module and behavior contract. It does not itself complete the Android Gradle build, execute DIG on Termux, run CMake/Go tests, connect a real QPU, or certify the APK. Those remain release gates.

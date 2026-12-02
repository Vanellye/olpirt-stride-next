# iOS TestFlight Administrator integration

This repository already contains a portable Objective-C++ CANIS bridge at `ios/include/CanisBridge.h` and `ios/src/CanisBridge.mm`. This document registers it as a candidate existing iOS integration target; it does not claim an Xcode app target, scheme, signed archive, IPA, or TestFlight build exists.

Follow `Vanellye/CodEXgen/docs/IOS-TESTFLIGHT-ADMIN-RUNFLOW.md` for the promotion ladder, approvals, credential isolation, macOS/Xcode build requirements, and release controls.

The CANIS bridge is deterministic validation only. Keep permission prompts transparent and controls for pause, disable, export, and delete. Do not add background tracking or sensor collection by default.

Repository mutations remain feature-branch-only; no default-branch write or merge is authorized by this integration record.

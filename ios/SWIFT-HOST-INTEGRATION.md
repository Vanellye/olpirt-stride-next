# CANIS Swift host integration

CANIS remains a native Objective-C++ bridge. The Swift host should import the generated CANISBridge module and call only the documented C ABI / Objective-C surface from CanisBridge.h.

## Integration gates
- Confirm the public header is self-contained and does not expose private provider credentials.
- Keep transport, identity, and storage adapters isolated behind the bridge.
- Add a Swift host adapter with explicit lifecycle and error mapping before app integration.
- Add unit tests for malformed input, cancellation, unavailable providers, and deterministic cleanup.
- Do not enable network or device permissions implicitly.
- Validate the package on an Apple Xcode runner before adding it to the ERIA app target.

This package manifest is an integration starting point; it is not evidence that the framework has compiled or shipped.

# 7'OG Transient Internet (OTI)

## Purpose

OTI replaces a single mirrored, always-on upstream assumption with a **time-bounded contact fabric**. Connectivity is represented as expiring opportunities that can be discovered, ranked, used while valid, and discarded when expired.

## New model

1. **Transient contact leases** — every path has an expiry, declared authorization, upstream capability, capacity estimate, latency and provenance. Expired contacts are removed.
2. **Path diversity** — OG-PATH ranks available paths. OTI adds time-aware lease selection and makes no promise that a path exists.
3. **Delay-tolerant delivery** — OTI-DTN stores bounded, expiring payloads, exposes custody leases, and requires digest-matched acknowledgement. The initial queue is memory-backed; production requires an encrypted durable store, quotas, abuse controls and authenticated custody receipts.
4. **Authorized stream ingestion** — OTI-BROADCAST normalizes frames from an explicitly authorized source adapter, preserves provenance and records whether a source signature was actually verified. It does not tune a receiver, defeat encryption, or bypass subscription/access controls.
5. **Authenticated delay-tolerant delivery** — OTI-ENVELOPE binds payload bytes, sender key fingerprint, content type, message identity and expiry into an Ed25519 signature. OTI-SECURE-DTN signs before queueing, verifies against an operator-enrolled key map, and commits replay state only when a consumer acknowledges accepted content. Queue and replay state are currently in memory.\n6. **Explicit peer transport** — OTI-PEER uses mutual TLS 1.3, CA validation, certificate fingerprint pins, bounded length-prefixed frames and signed-envelope verification. Peers are addressed explicitly; there is no network scanning or opportunistic joining. The transport is a software adapter and still needs controlled certificate provisioning, network/firewall policy and end-to-end field testing.\n7. **Provider control plane** — OTI-PROVIDER models plans, subscribers and authorization-gated sessions. It is a control-plane prototype, not packet forwarding, billing, peering or a complete ISP.

## What “below binary / quantum” means in engineering

Use a layered representation model, not a claim that classical computers can transmit arbitrary data below physical bit limits:

- **Application symbols:** Ɣơ graphemes, phonemes, semantic tokens and reversible transforms.
- **Structured payloads:** typed records, frames, provenance, timestamps and content identifiers.
- **Classical transport:** bytes, packets, frames and error correction.
- **Physical channel:** actual optical, copper, RF or other medium, with its own bandwidth, noise and regulatory constraints.
- **Quantum research adapter:** a separate future interface for authenticated quantum-device services, quantum random-number sources or quantum networking experiments. No quantum state, qubit transmission or quantum advantage is asserted by the current OTI software.

A Ɣơ codec can make application data more expressive or efficient, but it cannot evade channel capacity, encryption boundaries, entropy requirements or the laws of physics.

## Ethical reception

Accept content only from:
- Public broadcasts that are lawfully receivable.
- Licensed or contractually authorized feeds.
- User-owned streams and devices.
- Peer relays with explicit opt-in and authenticated identity.
- Standard IP multicast or unicast sources the operator is permitted to use.

Do not capture private communications, defeat access controls, impersonate subscriber devices, or retransmit content without the required rights.

## Running tests

```sh
node --test tools/test_oti_network.mjs\nnode --test tools/test_oti_envelope.mjs\nnode --test tools/test_oti_secure_dtn.mjs\nnode --test tools/test_oti_peer.mjs
```

## Authenticated delay-tolerant channel

The next transport boundary is `SecureDelayTolerantChannel`:

- Outbound payloads are wrapped in signed Ed25519 envelopes before entering the delay-tolerant queue.
- Inbound envelopes are checked against an operator-enrolled public-key map; sender-provided verification flags are never trusted.
- Payload digest, sender key fingerprint, message identity and expiry are bound into the signature.
- Replay state is committed only when the consumer acknowledges an accepted message, so a transient processing failure can be retried without poisoning the replay guard.
- Untrusted or malformed envelopes are not acknowledged by the secure channel and remain available for controlled retry or quarantine.

This is still an in-memory prototype. Production must persist the queue and replay ledger atomically, protect private keys in hardware-backed storage where available, support key enrollment/rotation/revocation, and produce authenticated custody receipts.

## Peer trust and delivery contract\n\nThe mutual-TLS peer adapter requires a CA-issued client and server certificate, explicit peer certificate fingerprint pins, and an operator-maintained Ed25519 trusted-key map. A peer message is accepted only after its envelope signature, payload digest and expiry pass validation. The receiving application must complete its acceptance callback before the peer adapter commits the replay identifier and returns a digest-matched acknowledgement. If the callback fails, the connection closes without acknowledging, allowing the sender to retry. The in-memory replay ledger is not crash-safe; production must persist acceptance and replay state atomically.\n\n## Production gates

- Durable encrypted queue and subscriber isolation.
- Authenticated peer identity, signed custody receipts and key rotation.
- Real socket/QUIC transport, firewall and route integration.
- Actual authorized upstream and measured end-to-end reachability.
- IP address resources, routing/peering agreements and applicable operator registrations.
- Lawful intercept, privacy, abuse response, consumer protection and billing controls as applicable.
- Authorized broadcast source agreements and rights management.
- Independent security review and load testing.

OTI is an evolutionary overlay and service-control foundation. It does not create internet access without an actual bearer and authorized upstream.


## OTI Quantum-Resilient Channel (QRC)

The removed OG-TUNNEL is not revived. Its replacement is an independently versioned OTI protocol module with a different handshake, trust model and routing boundary.

### Cryptographic profile

- **Key establishment:** ML-KEM-768 encapsulation combined with a fresh ephemeral X25519 agreement. Both secrets are fed into a domain-separated HKDF-SHA-384 schedule.
- **Peer identity:** ML-DSA-65 signatures authenticate the initiator and responder handshake records. Public-key fingerprints must already exist in operator-controlled trust maps. No trust-on-first-use.
- **Transcript binding:** signatures cover canonical handshake fields; the response binds the offer digest; traffic keys bind both signed records and both nonces.
- **Data protection:** separate directional AES-256-GCM keys and nonce prefixes; monotonic per-direction sequence numbers; authenticated protocol metadata; replay rejection.
- **Binary representation:** raw bytes internally and strict hexadecimal wire fields. The module does not use Base64.
- **Runtime gate:** Node.js 24.7+ with ML-KEM-768, ML-DSA-65 and the Node KEM API. Unsupported runtimes fail closed; there is no silent downgrade to classical cryptography.

This is a hybrid post-quantum-resistant software profile, not quantum key distribution, quantum randomness, or a claim of immunity to all future cryptanalysis. The X25519 component adds classical diversity to the KEM secret; ML-KEM-768 is the post-quantum component, and ML-DSA-65 supplies post-quantum identity signatures.

### Adaptive path director

OTI-PATH-DIRECTOR tracks observed RTT and loss with exponentially weighted moving averages, then scores eligible routes using estimated capacity, loss, latency, cost and congestion. It can assign batches over multiple authorized hybrid-PQ paths and applies in-flight backpressure. It refuses classical-only, stale, disconnected or unauthorized routes when hybrid-PQ policy is required.

The director returns a routing plan; it does not itself open sockets, install operating-system routes or create bandwidth. A future host transport adapter must execute the plan and feed measured delivery telemetry back into the director.

### Processing and speed policy

- Frame encryption uses bounded asynchronous Web Crypto dispatch.
- Batch size and concurrency are capped to prevent memory and CPU exhaustion.
- Each frame has a unique directional sequence and authenticated metadata.
- Interactive flows can favor low latency; bulk flows can favor estimated goodput.
- Multipath assignment is policy-based and only uses authenticated, authorized paths.
- Any claimed acceleration must be established by target-device benchmarks against a single-path baseline. No speed multiplier is assumed.

### Required verification before production

- Known-answer and interoperability vectors for ML-KEM-768 and ML-DSA-65.
- Independent cryptographic review and downgrade/transcript-confusion testing.
- Persistent identity enrollment, rotation, revocation and hardware-backed private-key storage.
- Persistent replay/counter state with crash-safe session recovery.
- Packet loss, reordering, MTU, congestion, DoS, memory-pressure and multi-path failover testing.
- Android/Termux target build and device benchmarks.
- Integration with the OTI mutual-TLS peer carrier and an actual authorized upstream.


## OTI-QRC peer socket adapter

`oti-quantum-peer.mjs` connects the cryptographic channel to an explicitly addressed TLS socket. It requires mutual TLS 1.3, a CA-validated certificate chain, an operator-provisioned certificate fingerprint pin, and a separate ML-DSA-65 identity trust map. The first application frame is the signed QRC handshake; all subsequent payloads and acknowledgements are protected by the derived directional AES-GCM keys. Writes are serialized so anti-replay sequence order is preserved even when application callers submit multiple sends concurrently. A message is acknowledged only after the receiver's application callback completes.

The adapter does not scan for peers, bypass firewalls, install routes or create an upstream. It is an endpoint transport component, not an ISP by itself.

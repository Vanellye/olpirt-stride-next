# Genesis38 live Quantinuum exercise broker

This is the local, loopback-only Nexus broker used by the Quantum Lab. It uses the official `qnexus` client and `pytket`; it does not use legacy QAPI endpoints.

## 1. Install and authenticate

Use a Python environment on a trusted computer with network access:

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r quantinuum-bridge/requirements.txt
python quantinuum-bridge/broker.py --login
```

The login command opens the official Nexus browser authentication flow. Do not paste credentials or tokens into Genesis38 or GitHub. Confirm your Nexus organization, project access and hardware entitlement in the Nexus portal.

## 2. Start the broker

```sh
python quantinuum-bridge/broker.py
```

The broker binds only to `127.0.0.1:8787`. Keep it local. Do not expose this development server to the internet. For remote use, place it behind a separately authenticated HTTPS reverse proxy with an origin allowlist and rate limits.

Configuration:
- `GENESIS38_NEXUS_PROJECT` project name (default `Genesis38 Live Exercise`)
- `GENESIS38_MAX_SHOTS` shot ceiling (default 1,000)
- `GENESIS38_MAX_COST_HQC` maximum hardware cost cap passed to Nexus (default 1.0 HQC)
- Device labels can be overridden with `GENESIS38_H2_HARDWARE`, `GENESIS38_H2_EMULATOR`, `GENESIS38_HELIOS_HARDWARE`, and `GENESIS38_HELIOS_EMULATOR`.

## 3. Circuit format

This first live exercise path intentionally supports a small validated pytket JSON circuit format, not arbitrary Python or Guppy source. Example Bell-state circuit:

```json
{
  "qubits": 2,
  "operations": [
    {"gate":"H","qubit":0},
    {"gate":"CX","control":0,"target":1},
    {"gate":"MeasureAll"}
  ]
}
```

Allowed gates: H, X, Y, Z, CX, MeasureAll. Up to 20 qubits, 100 operations, and the configured shot ceiling. Guppy is visible as a future app option but is rejected by this broker until a dedicated Guppy-to-Nexus flow is added.

## 4. Hardware exercise sequence

1. Select H2 or Helios emulator and submit the Bell-state circuit.
2. Refresh the job until Nexus reports a terminal status and inspect counts.
3. Verify the project, backend, shot count and cost estimate in Nexus.
4. Select a hardware target only when your Nexus account has access and the hardware cost cap is acceptable.
5. Tick the in-app hardware approval and submit one bounded test job. The broker independently enforces its shot and HQC cap.
6. Record the Nexus job and result in your experiment notes.

The client-side approval checkbox is not a substitute for provider permissions or account quotas. Hardware availability, actual charges, and result quality are determined by Nexus and the selected system. This code has not been authenticated against your account or used to submit a live hardware job.

## API contract

- `GET /health`
- `POST /v1/quantum/jobs`
- `GET /v1/quantum/jobs/{job_id}`

Job references are held in broker memory for this first exercise build; restarting the broker clears the app's local job lookup. Nexus retains its own project/job records.

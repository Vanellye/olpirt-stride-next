# CANIS Halo — Canine Assistance & Notice Intelligence System

## Concept
A proposed lightweight, breakaway-compatible canine wearable paired with an owner-controlled phone application. It surfaces interpretable observations; it does not diagnose illness or replace direct observation or veterinary care.

## Initial features
- Activity/rest trends from an inertial sensor.
- Ambient temperature trend, explicitly distinguished from body temperature.
- Optional geofence transitions, preferably computed on-device.
- Battery, connectivity, freshness, and sensor-confidence indicators.
- Handler notes and contextual tags.
- Local-first storage, explicit export, and deletion controls.

## Safety constraints
- No shock, electric stimulation, punitive vibration, startling sound, or remote restraint.
- No autonomous medication, feeding, doors, gates, or vehicle control.
- Alerts identify signal, timestamp, confidence, and limitations.
- Breakaway attachment; no interference with breathing, movement, hearing, or normal behavior.
- Fit, mass, skin contact, heating, water resistance, and chewing hazards require assessment before animal use.
- Owner can pause sensing, disable location, export, and delete data.
- Never present ambient temperature as body temperature or trends as a diagnosis.

## Validation gates
1. Bench-test without an animal.
2. Verify calibration, sampling, clock drift, stale data, and battery behavior.
3. Review enclosure thermal and mechanical safety.
4. Test handler usability with simulated data.
5. Obtain veterinary and animal-welfare review before any animal-worn study.
6. Supervised fit evaluation only after written risk review and owner consent.

## Status
Concept plus portable C++ data-validation scaffold. No hardware prototype, veterinary validation, or animal testing is claimed.

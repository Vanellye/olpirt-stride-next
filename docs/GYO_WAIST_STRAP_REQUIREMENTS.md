# Ɣơ Modular Waist-Strap Replacement — Design Requirements

Status: concept specification only; no dimensions or fabrication release.

## Purpose
A modular, non-invasive wearable mounting platform that can host project-specific electronics and read-only sensing modules without assuming the ARTIQ core itself is body-worn.

## Architecture
- Base strap: adjustable textile or equivalent skin-compatible band, replaceable and washable with electronics removed.
- Device pod: removable enclosure with rounded edges, strain relief, and a mechanically retained lid.
- Adapter interface: replaceable mount plates; no drilling, soldering, or modification of the ARTIQ device.
- Electrical interface: keyed low-voltage connector, reverse-polarity protection, current limiting, and isolated sensor input.
- Data interface: Ɣơ device profile and typed telemetry records; read-only default.
- Safety: no stimulation, actuation, medical claim, or safety-critical control; thermal and skin-contact testing required before wear.

## Fit and validation gates
1. Measure the actual target device and desired body location.
2. Record mass, dimensions, mounting points, connector type, voltage/current limits, and environmental constraints from verified documentation.
3. Produce a dimensioned adapter drawing only after measurements are supplied or verified.
4. Bench-test enclosure retention, cable strain relief, electrical isolation, temperature rise, and ingress assumptions.
5. Conduct fit and skin-contact review before any human-wear test.

## Not yet specified
Physical device model, strap width/length, enclosure dimensions, material grade, attachment geometry, battery, connector pinout, and electrical limits. Do not infer these values from the ARTIQ software driver or IP address.

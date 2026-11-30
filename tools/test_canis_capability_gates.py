import unittest
from canis.pets.capability_gates import (
    Capability, CapabilityGrant, GateError, apply_grant, initial_state,
    require_per_action_confirmation, validate_grant,
)


class CapabilityGateTests(unittest.TestCase):
    def grant(self, capability, constraints=("narrow_scope",)):
        return CapabilityGrant("001", capability, "reviewer-01", "test purpose",
                               "2027-01-01T00:00:00Z", tuple(constraints))

    def test_registry_approval_does_not_activate(self):
        state = initial_state("001", True)
        self.assertFalse(state.live_activated)
        self.assertFalse(state.autonomous_actions)
        self.assertFalse(state.persistent_memory)
        self.assertFalse(state.analytics)
        self.assertFalse(state.external_device_permissions)

    def test_unreviewed_registry_cannot_receive_capability(self):
        state = initial_state("001", False)
        with self.assertRaises(GateError):
            apply_grant(state, self.grant(Capability.LIVE_ACTIVATION))

    def test_grant_is_pet_scoped(self):
        state = initial_state("001", True)
        grant = CapabilityGrant("002", Capability.LIVE_ACTIVATION, "reviewer-01",
                                "test", "2027-01-01", ())
        with self.assertRaises(GateError):
            apply_grant(state, grant)

    def test_device_access_requires_narrow_constraints(self):
        state = initial_state("001", True)
        with self.assertRaises(GateError):
            apply_grant(state, self.grant(Capability.EXTERNAL_DEVICE))
        with self.assertRaises(GateError):
            apply_grant(state, self.grant(Capability.EXTERNAL_DEVICE, ("all devices",)))
        self.assertTrue(require_per_action_confirmation(Capability.EXTERNAL_DEVICE))

    def test_autonomy_blocks_high_impact_actions(self):
        state = initial_state("001", True)
        with self.assertRaises(GateError):
            apply_grant(state, self.grant(Capability.AUTONOMOUS_ACTIONS, ("feeding",)))

    def test_memory_requires_user_controls_and_encryption(self):
        state = initial_state("001", True)
        with self.assertRaises(GateError):
            apply_grant(state, self.grant(Capability.PERSISTENT_MEMORY, ("explicit_opt_in",)))
        good = self.grant(Capability.PERSISTENT_MEMORY,
                          ("explicit_opt_in", "view_export_delete", "retention_limit", "encryption_at_rest"))
        self.assertTrue(apply_grant(state, good).persistent_memory)

    def test_analytics_requires_opt_in_and_minimization(self):
        state = initial_state("001", True)
        with self.assertRaises(GateError):
            apply_grant(state, self.grant(Capability.ANALYTICS, ("explicit_opt_in",)))
        good = self.grant(Capability.ANALYTICS,
                          ("explicit_opt_in", "data_minimization", "aggregation", "opt_out"))
        self.assertTrue(apply_grant(state, good).analytics)


if __name__ == "__main__":
    unittest.main()

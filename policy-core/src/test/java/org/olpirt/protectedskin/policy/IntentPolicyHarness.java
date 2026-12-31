package org.olpirt.protectedskin.policy;

/** Offline deterministic smoke harness; run with assertions enabled. */
public final class IntentPolicyHarness {
    private static int checks;
    private static void check(boolean condition, String label) {
        checks++;
        if (!condition) throw new AssertionError(label);
    }

    public static void main(String[] args) {
        IntentPolicyMachine m = new IntentPolicyMachine();
        check(m.state() == IntentPolicyMachine.State.DISABLED, "initially disabled");
        check(m.request(IntentPolicyMachine.Intent.VIEW_LOCAL_STATUS)
                == IntentPolicyMachine.Decision.ALLOW_LOCAL, "local status allowed");
        check(m.request(IntentPolicyMachine.Intent.SEND_DATA)
                == IntentPolicyMachine.Decision.REQUIRE_EXPLICIT_APPROVAL, "send requires approval");
        check(!m.activate(), "cannot activate before approval");
        check(m.beginApproval(), "approval flow begins");
        check(!m.activate(), "cannot activate while awaiting approval");
        check(!m.recordUserApproval(false), "denial is not approval");
        check(m.state() == IntentPolicyMachine.State.DISABLED, "denial returns disabled");
        check(m.beginApproval(), "approval can be retried");
        check(m.recordUserApproval(true), "explicit approval recorded");
        check(m.activate(), "approved state activates");
        check(!m.mayTransmit(), "policy core never transmits");
        m.revoke();
        check(m.state() == IntentPolicyMachine.State.REVOKED, "revocation closes state");
        check(!m.activate(), "revoked state cannot activate");
        check(m.request(IntentPolicyMachine.Intent.SEND_DATA)
                == IntentPolicyMachine.Decision.DENY, "revoked state denies");
        check(m.request(IntentPolicyMachine.Intent.RECOVERY_STOP)
                == IntentPolicyMachine.Decision.EMERGENCY_STOP, "recovery stop available");
        check(m.state() == IntentPolicyMachine.State.DISABLED, "recovery stop disables");
        m.failClosed();
        check(m.request(IntentPolicyMachine.Intent.ENABLE_NETWORK_PATH)
                == IntentPolicyMachine.Decision.DENY, "failed state denies");
        System.out.println("PASS: " + checks + " deterministic policy checks");
    }
}

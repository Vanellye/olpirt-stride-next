package org.olpirt.protectedskin.policy;

/**
 * Platform-neutral, deterministic authorization state machine.
 * This class performs no I/O and grants no Android or network permissions.
 */
public final class IntentPolicyMachine {
    public enum State { DISABLED, AWAITING_USER_APPROVAL, AUTHORIZED, ACTIVE, REVOKED, FAILED }
    public enum Intent { VIEW_LOCAL_STATUS, EXPORT_DIAGNOSTIC, ENABLE_NETWORK_PATH, SEND_DATA, RECOVERY_STOP }
    public enum Decision { ALLOW_LOCAL, REQUIRE_EXPLICIT_APPROVAL, DENY, EMERGENCY_STOP }

    private State state = State.DISABLED;
    private boolean userApproval = false;
    private long generation = 0L;

    public synchronized State state() { return state; }
    public synchronized long generation() { return generation; }

    public synchronized Decision request(Intent intent) {
        if (intent == null) return Decision.DENY;
        if (intent == Intent.RECOVERY_STOP) {
            state = State.DISABLED;
            userApproval = false;
            generation++;
            return Decision.EMERGENCY_STOP;
        }
        if (intent == Intent.VIEW_LOCAL_STATUS) return Decision.ALLOW_LOCAL;
        if (state == State.FAILED || state == State.REVOKED) return Decision.DENY;
        if (intent == Intent.EXPORT_DIAGNOSTIC) return Decision.REQUIRE_EXPLICIT_APPROVAL;
        if (intent == Intent.ENABLE_NETWORK_PATH || intent == Intent.SEND_DATA) {
            return Decision.REQUIRE_EXPLICIT_APPROVAL;
        }
        return Decision.DENY;
    }

    public synchronized boolean beginApproval() {
        if (state != State.DISABLED && state != State.REVOKED) return false;
        state = State.AWAITING_USER_APPROVAL;
        userApproval = false;
        generation++;
        return true;
    }

    public synchronized boolean recordUserApproval(boolean approved) {
        if (state != State.AWAITING_USER_APPROVAL) return false;
        userApproval = approved;
        state = approved ? State.AUTHORIZED : State.DISABLED;
        generation++;
        return approved;
    }

    /** Adapter may activate only after an explicit approval for this generation. */
    public synchronized boolean activate() {
        if (state != State.AUTHORIZED || !userApproval) return false;
        state = State.ACTIVE;
        generation++;
        return true;
    }

    public synchronized void revoke() {
        userApproval = false;
        state = State.REVOKED;
        generation++;
    }

    public synchronized void failClosed() {
        userApproval = false;
        state = State.FAILED;
        generation++;
    }

    public synchronized boolean mayTransmit() {
        // This core intentionally never authorizes transmission by itself.
        return false;
    }
}

package app.buddy.assistant.canis;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * Durable, scope-specific consent state.
 * Call grantAfterConfirmation only from a visible UI action after the user explicitly confirms.
 */
public final class CanisMemoryConsentStore {
    private static final String PREFS = "canis_memory_consent_v1";
    private final SharedPreferences prefs;

    public CanisMemoryConsentStore(Context context) {
        if (context == null) throw new IllegalArgumentException("context required");
        prefs = context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public boolean isGranted(String scope) {
        return valid(scope) && prefs.getBoolean(key(scope), false);
    }

    public boolean grantAfterConfirmation(String scope, boolean userConfirmed) {
        if (!valid(scope) || !userConfirmed) return false;
        return prefs.edit().putBoolean(key(scope), true).commit();
    }

    public boolean revoke(String scope) {
        if (!valid(scope)) return false;
        return prefs.edit().remove(key(scope)).commit();
    }

    private static boolean valid(String scope) {
        return scope != null && !scope.trim().isEmpty() && scope.length() <= 256;
    }

    private static String key(String scope) {
        // Scope is hashed to keep preference keys bounded and avoid leaking identifiers.
        try {
            byte[] d = java.security.MessageDigest.getInstance("SHA-256")
                    .digest(scope.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder s = new StringBuilder("scope.");
            for (byte b : d) s.append(String.format(java.util.Locale.ROOT, "%02x", b & 0xff));
            return s.toString();
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}

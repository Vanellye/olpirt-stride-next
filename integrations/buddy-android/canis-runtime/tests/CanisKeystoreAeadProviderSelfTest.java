package app.buddy.assistant.canis;

import java.util.Arrays;

/**
 * Device-side smoke checks. Invoke from an Android instrumentation test on a disposable test scope.
 * This is not run automatically by javac/CI and must never be pointed at a user's real memory scope.
 */
public final class CanisKeystoreAeadProviderSelfTest {
    private CanisKeystoreAeadProviderSelfTest() {}

    public static void run() {
        final String scope = "canis-test-scope-keystore-smoke";
        final byte[] plain = "CANIS Keystore persistence test".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        final byte[] aad = "scope=test;schema=1".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        CanisKeystoreAeadProvider first = new CanisKeystoreAeadProvider();
        CanisKeystoreAeadProvider afterReopen = new CanisKeystoreAeadProvider();

        byte[] sealed = first.seal(scope, plain, aad);
        require(sealed != null && sealed.length > 29, "AES-GCM seal failed");
        byte[] sealedAgain = first.seal(scope, plain, aad);
        require(sealedAgain != null && !Arrays.equals(sealed, sealedAgain), "GCM IV was reused");

        byte[] reopened = afterReopen.open(scope, sealed, aad);
        require(Arrays.equals(plain, reopened), "Keystore key did not survive provider recreation");

        byte[] wrongAad = afterReopen.open(scope, sealed, "wrong".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        require(wrongAad == null, "AAD tampering was not rejected");

        byte[] tampered = sealed.clone();
        tampered[tampered.length - 1] ^= 0x01;
        require(afterReopen.open(scope, tampered, aad) == null, "Ciphertext tampering was not rejected");

        require(afterReopen.open(scope + "-other", sealed, aad) == null,
                "A different memory scope decrypted this scope's ciphertext");
        require(afterReopen.destroyScopeKey(scope), "Scope key destruction failed");
        require(afterReopen.open(scope, sealed, aad) == null, "Deleted scope key still decrypted data");
    }

    private static void require(boolean ok, String message) {
        if (!ok) throw new AssertionError(message);
    }
}

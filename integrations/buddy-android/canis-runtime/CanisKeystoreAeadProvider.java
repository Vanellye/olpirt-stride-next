package app.buddy.assistant.canis;

import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.security.MessageDigest;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Android Keystore-backed, per-scope AES-256-GCM provider. API 23+ only. */
public final class CanisKeystoreAeadProvider {
    private static final String STORE = "AndroidKeyStore";
    private static final String PREFIX = "canis.mem.v1.";
    private static final byte VERSION = 1;
    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;
    private final Object lock = new Object();

    public byte[] seal(String scope, byte[] plaintext, byte[] aad) {
        if (scope == null || scope.isEmpty() || plaintext == null || aad == null) return null;
        synchronized (lock) {
            try {
                SecretKey key = getOrCreate(scope);
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(Cipher.ENCRYPT_MODE, key);
                cipher.updateAAD(aad);
                byte[] iv = cipher.getIV();
                if (iv == null || iv.length != IV_BYTES) return null;
                byte[] encrypted = cipher.doFinal(plaintext);
                ByteBuffer out = ByteBuffer.allocate(1 + IV_BYTES + encrypted.length);
                out.put(VERSION).put(iv).put(encrypted);
                return out.array();
            } catch (GeneralSecurityException | RuntimeException e) {
                return null; // fail closed; never persist plaintext
            }
        }
    }

    public byte[] open(String scope, byte[] sealed, byte[] aad) {
        if (scope == null || scope.isEmpty() || sealed == null || aad == null
                || sealed.length < 1 + IV_BYTES + 16 || sealed[0] != VERSION) return null;
        synchronized (lock) {
            try {
                SecretKey key = getExisting(scope);
                if (key == null) return null;
                byte[] iv = new byte[IV_BYTES];
                System.arraycopy(sealed, 1, iv, 0, IV_BYTES);
                byte[] ciphertext = new byte[sealed.length - 1 - IV_BYTES];
                System.arraycopy(sealed, 1 + IV_BYTES, ciphertext, 0, ciphertext.length);
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, iv));
                cipher.updateAAD(aad);
                return cipher.doFinal(ciphertext); // AEADBadTagException rejects tampering
            } catch (GeneralSecurityException | RuntimeException e) {
                return null;
            }
        }
    }

    public boolean destroyScopeKey(String scope) {
        if (scope == null || scope.isEmpty()) return false;
        synchronized (lock) {
            try {
                KeyStore ks = keyStore();
                String alias = alias(scope);
                if (ks.containsAlias(alias)) ks.deleteEntry(alias);
                return !ks.containsAlias(alias);
            } catch (GeneralSecurityException | java.io.IOException | RuntimeException e) {
                return false;
            }
        }
    }

    private SecretKey getOrCreate(String scope) throws GeneralSecurityException, java.io.IOException {
        KeyStore ks = keyStore();
        String name = alias(scope);
        if (ks.containsAlias(name)) return (SecretKey) ks.getKey(name, null);
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, STORE);
        KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(name,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setKeySize(256)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setRandomizedEncryptionRequired(true)
                .build();
        generator.init(spec);
        return generator.generateKey();
    }

    private SecretKey getExisting(String scope) throws GeneralSecurityException, java.io.IOException {
        KeyStore ks = keyStore();
        if (!ks.containsAlias(alias(scope))) return null;
        return (SecretKey) ks.getKey(alias(scope), null);
    }

    private static KeyStore keyStore() throws GeneralSecurityException, java.io.IOException {
        if (Build.VERSION.SDK_INT < 23) throw new GeneralSecurityException("Android Keystore AES-GCM requires API 23+");
        KeyStore ks = KeyStore.getInstance(STORE);
        ks.load(null);
        return ks;
    }

    private static String alias(String scope) throws GeneralSecurityException {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(scope.getBytes(StandardCharsets.UTF_8));
        StringBuilder hex = new StringBuilder(PREFIX);
        for (byte b : digest) hex.append(String.format(java.util.Locale.ROOT, "%02x", b & 0xff));
        return hex.toString();
    }
}

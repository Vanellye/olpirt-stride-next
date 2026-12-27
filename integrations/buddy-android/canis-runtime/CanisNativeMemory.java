package app.buddy.assistant.canis;

import android.content.Context;
import java.io.File;

/** Narrow JNI facade for the existing C++ EncryptedMemoryStore. */
public final class CanisNativeMemory {
    static {
        System.loadLibrary("canis_jni");
    }

    private long handle;

    /** Always places the journal under this app's private files directory. */
    public synchronized void open(Context context, CanisKeystoreAeadProvider keys,
                                  CanisMemoryConsentStore consent) {
        if (handle != 0) throw new IllegalStateException("CANIS memory already open");
        if (context == null || keys == null || consent == null)
            throw new IllegalArgumentException("context, Keystore and consent are required");
        File privateDirectory = context.getApplicationContext().getFilesDir();
        if (privateDirectory == null || !privateDirectory.isDirectory() || !privateDirectory.canWrite())
            throw new IllegalStateException("Buddy private files directory is unavailable");
        File journal = new File(privateDirectory, "canis-memory-v1.journal");
        handle = nativeCreateStore(journal.getAbsolutePath(), keys, consent);
        if (handle == 0) throw new IllegalStateException("Unable to initialize CANIS memory store");
    }

    public synchronized boolean append(String scope, String conversationId,
                                        String actor, String payload) {
        return handle != 0 && nativeAppend(handle, scope, conversationId, actor, payload);
    }

    /** Returns hex-encoded fields: scope|conversation|actor|payload|sequence. */
    public synchronized String[] readScope(String scope) {
        if (handle == 0) throw new IllegalStateException("CANIS memory is closed");
        return nativeReadScope(handle, scope);
    }

    /** Delete ciphertext first (destroying its per-scope key), then revoke persisted consent. */
    public synchronized boolean eraseAndRevokeScope(String scope, CanisMemoryConsentStore consent) {
        if (handle == 0 || consent == null || scope == null || scope.isEmpty()) return false;
        if (!nativeEraseScope(handle, scope)) return false;
        return consent.revoke(scope);
    }

    public synchronized void close() {
        if (handle != 0) {
            nativeDestroyStore(handle);
            handle = 0;
        }
    }

    private static native long nativeCreateStore(String path, CanisKeystoreAeadProvider keys,
                                                  CanisMemoryConsentStore consent);
    private static native boolean nativeAppend(long handle, String scope, String conversationId,
                                                String actor, String payload);
    private static native String[] nativeReadScope(long handle, String scope);
    private static native boolean nativeEraseScope(long handle, String scope);
    private static native void nativeDestroyStore(long handle);
}

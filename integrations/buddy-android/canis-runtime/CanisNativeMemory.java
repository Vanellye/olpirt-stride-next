package app.buddy.assistant.canis;

import java.io.File;

/** Narrow JNI facade for the existing C++ EncryptedMemoryStore. */
public final class CanisNativeMemory {
    static {
        System.loadLibrary("canis_core");
    }

    private long handle;

    public synchronized void open(File privateDirectory,
                                  CanisKeystoreAeadProvider keys,
                                  CanisMemoryConsentStore consent) {
        if (handle != 0) throw new IllegalStateException("CANIS memory already open");
        if (privateDirectory == null || keys == null || consent == null)
            throw new IllegalArgumentException("private directory, Keystore and consent are required");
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

    public synchronized boolean eraseScope(String scope) {
        return handle != 0 && nativeEraseScope(handle, scope);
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

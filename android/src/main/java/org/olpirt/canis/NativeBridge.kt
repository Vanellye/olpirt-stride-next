package org.olpirt.canis

/** Thin JNI facade. The host app owns permissions, sensors, and user consent. */
object NativeBridge {
    init { System.loadLibrary("canis_android") }

    external fun nativeValidateObservation(valid: Boolean, timestampMs: Long): Boolean
    external fun nativeVersion(): String
}

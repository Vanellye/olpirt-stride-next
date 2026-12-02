package org.olpirt.canis

/** Thin JNI facade. The host app owns permissions, sensors, and user consent. */
object NativeBridge {
    init { System.loadLibrary("canis_android") }

    external fun nativeValidateObservation(valid: Boolean, timestampMs: Long): Boolean
    external fun nativeVersion(): String

    external fun nativeHardwareTargetCount(): Int
    external fun nativeHardwareTargetId(index: Int): String?
    external fun nativeHardwareTargetName(index: Int): String?
    external fun nativeHardwareTargetIsPhysical(index: Int): Boolean
    external fun nativeHardwareTargetIsQuantumCapable(index: Int): Boolean

    /** Returns zero only when every required execution gate is satisfied. */
    external fun nativeHardwareExecutionGate(
        index: Int,
        enabled: Boolean,
        endpointConfigured: Boolean,
        firmwareVerified: Boolean,
        calibrationVerified: Boolean,
        interlocksVerified: Boolean,
        operatorApproved: Boolean
    ): Int
}

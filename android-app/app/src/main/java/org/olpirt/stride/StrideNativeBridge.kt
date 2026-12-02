package org.olpirt.stride

object StrideNativeBridge {
    init { System.loadLibrary("stride_android") }
    external fun nativeBuildStandard(): String
}

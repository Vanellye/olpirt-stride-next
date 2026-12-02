package org.olpirt.canis.demo

import android.app.Activity
import android.os.Bundle
import android.widget.TextView
import org.olpirt.canis.NativeBridge
import org.olpirt.stride.StrideNativeBridge

class MainActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val canisVersion = NativeBridge.nativeVersion()
        val observationAccepted = NativeBridge.nativeValidateObservation(true, System.currentTimeMillis())
        val strideStandard = StrideNativeBridge.nativeBuildStandard()
        val report = """
            CANIS native bridge: ${if (observationAccepted) "PASS" else "FAIL"}
            CANIS engine: $canisVersion
            STRIDE C++ standard: $strideStandard
            ABI: arm64-v8a
        """.trimIndent()
        setContentView(TextView(this).apply {
            text = report
            textSize = 18f
            setPadding(32, 48, 32, 32)
        })
    }
}

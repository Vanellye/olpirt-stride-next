package org.olpirt.canisapp

import android.app.Activity
import android.os.Bundle
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import org.olpirt.canis.NativeBridge

class MainActivity : Activity() {
    private lateinit var status: TextView
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(32, 32, 32, 32) }
        root.addView(TextView(this).apply { text = "CANIS · Native Bridge"; textSize = 26f })
        status = TextView(this).apply { textSize = 16f; text = "Engine ${NativeBridge.nativeVersion()}\nReady for a local validation check."; setPadding(0, 24, 0, 24) }
        root.addView(status)
        root.addView(Button(this).apply {
            text = "Validate current observation"
            setOnClickListener {
                val now = System.currentTimeMillis()
                val accepted = NativeBridge.nativeValidateObservation(true, now)
                status.text = if (accepted) "ACCEPTED\nCANIS ${NativeBridge.nativeVersion()}\nTimestamp: $now" else "REJECTED\nObservation failed native validation."
            }
        })
        root.addView(TextView(this).apply { text = "Local demonstration only. No sensors, network transmission, companion actions, or background collection are enabled."; textSize = 12f; setPadding(0, 24, 0, 0) })
        setContentView(root)
    }
}

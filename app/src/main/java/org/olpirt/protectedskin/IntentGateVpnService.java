package org.olpirt.protectedskin;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Intent;
import android.net.VpnService;
import android.os.Build;
import android.os.ParcelFileDescriptor;

import java.io.FileInputStream;
import java.io.IOException;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Explicitly user-started local VPN sink. It routes IP traffic into a local TUN
 * interface and discards packets; it does not forward, inspect, store, or decrypt them.
 * No remote VPN provider or server is involved.
 */
public final class IntentGateVpnService extends VpnService {
    public static final String ACTION_START = "org.olpirt.protectedskin.action.START_LOCK";
    public static final String ACTION_STOP = "org.olpirt.protectedskin.action.STOP_LOCK";
    private static final String CHANNEL_ID = "protected_skin_network_lock";
    private static final int NOTIFICATION_ID = 7401;
    private static volatile boolean active;
    private final AtomicBoolean running = new AtomicBoolean(false);
    private ParcelFileDescriptor tunnel;
    private Thread discardThread;

    public static boolean isActive() { return active; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? ACTION_START : intent.getAction();
        if (ACTION_STOP.equals(action)) {
            stopLock();
            stopSelf();
            return START_NOT_STICKY;
        }
        startForeground(NOTIFICATION_ID, buildNotification());
        if (!running.get()) establishLock();
        return START_STICKY;
    }

    private Notification buildNotification() {
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID, "Protected Skin network lock", NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("Shows when the local traffic-blocking VPN is active.");
            manager.createNotificationChannel(channel);
        }
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);
        return builder.setSmallIcon(android.R.drawable.ic_lock_lock)
                .setContentTitle("Protected Skin network lock")
                .setContentText("IP traffic is being blocked on this device.")
                .setOngoing(true)
                .build();
    }

    private synchronized void establishLock() {
        if (running.get()) return;
        try {
            Builder builder = new Builder()
                    .setSession("Protected Skin — Intent Gate")
                    .addAddress("10.111.0.1", 32)
                    .addRoute("0.0.0.0", 0);
            if (Build.VERSION.SDK_INT >= 21) {
                builder.addAddress("fd42:1111:1111::1", 128).addRoute("::", 0);
            }
            tunnel = builder.establish();
            if (tunnel == null) {
                stopSelf();
                return;
            }
            running.set(true);
            active = true;
            final ParcelFileDescriptor localTunnel = tunnel;
            discardThread = new Thread(() -> {
                byte[] packet = new byte[32767];
                try (FileInputStream input = new FileInputStream(localTunnel.getFileDescriptor())) {
                    while (running.get()) {
                        int length = input.read(packet);
                        if (length < 0) break;
                        // Deliberately discard every packet. No forwarding path exists.
                    }
                } catch (IOException ignored) {
                    // Closing the TUN descriptor is the normal stop path.
                } finally {
                    active = false;
                }
            }, "ProtectedSkin-IntentGate");
            discardThread.start();
        } catch (RuntimeException error) {
            stopLock();
            stopSelf();
        }
    }

    private synchronized void stopLock() {
        running.set(false);
        active = false;
        if (tunnel != null) {
            try { tunnel.close(); } catch (IOException ignored) { }
            tunnel = null;
        }
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE);
        else stopForeground(true);
    }

    @Override
    public void onRevoke() {
        stopLock();
        stopSelf();
        super.onRevoke();
    }

    @Override
    public void onDestroy() {
        stopLock();
        super.onDestroy();
    }
}

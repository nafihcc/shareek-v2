package app.shareek.prayfirst;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Looper;
import android.provider.Settings;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Exposed to the website as `window.ShareekNative`.
 */
public class NativeBridge {

    static final int REQ_NOTIFICATIONS = 31;

    private final Activity activity;

    NativeBridge(Activity activity) {
        this.activity = activity;
    }

    private Context ctx() {
        return activity.getApplicationContext();
    }

    private void launch(Intent intent) {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            activity.startActivity(intent);
        } catch (RuntimeException ignored) {
            // No screen to handle it on this device.
        }
    }

    // ── Location helper ────────────────────────────────────────────────

    private volatile Location latestLocation;

    /** Requests a fresh GPS/Network location fix in the background on Android. */
    @JavascriptInterface
    @SuppressWarnings("deprecation")
    public void requestFreshLocation() {
        try {
            boolean hasFine = activity.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED;
            boolean hasCoarse = activity.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED;
            if (!hasFine && !hasCoarse) return;

            final LocationManager lm = (LocationManager) ctx().getSystemService(Context.LOCATION_SERVICE);
            if (lm == null) return;

            activity.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    final LocationListener listener = new LocationListener() {
                        @Override
                        public void onLocationChanged(Location loc) {
                            if (loc != null) {
                                latestLocation = loc;
                                if (!loc.hasAccuracy() || loc.getAccuracy() <= 80f) {
                                    try { lm.removeUpdates(this); } catch (SecurityException ignored) {}
                                }
                            }
                        }
                        @Override public void onStatusChanged(String p, int s, Bundle e) {}
                        @Override public void onProviderEnabled(String p) {}
                        @Override public void onProviderDisabled(String p) {}
                    };
                    try {
                        if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                            lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, listener, Looper.getMainLooper());
                        }
                        if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                            lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 1000L, 0f, listener, Looper.getMainLooper());
                        }
                    } catch (SecurityException | RuntimeException ignored) {}
                }
            });
        } catch (Throwable ignored) {}
    }

    /** Returns the freshest GPS/Network location if permission is granted, else "". */
    @JavascriptInterface
    public String getLastKnownLocation() {
        try {
            boolean hasFine = activity.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED;
            boolean hasCoarse = activity.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED;
            if (!hasFine && !hasCoarse) return "";

            LocationManager lm = (LocationManager) ctx().getSystemService(Context.LOCATION_SERVICE);
            if (lm == null) return "";

            Location best = latestLocation;
            List<String> providers = lm.getProviders(true);
            for (String p : providers) {
                try {
                    Location loc = lm.getLastKnownLocation(p);
                    if (loc == null) continue;
                    if (best == null || loc.getTime() > best.getTime()) {
                        best = loc;
                    }
                } catch (SecurityException ignored) {
                    // Provider skipped
                }
            }
            if (best == null) return "";

            JSONObject o = new JSONObject();
            o.put("latitude", best.getLatitude());
            o.put("longitude", best.getLongitude());
            if (best.hasAltitude()) {
                o.put("altitude", best.getAltitude());
            }
            if (best.hasAccuracy()) {
                o.put("accuracy", best.getAccuracy());
            }
            return o.toString();
        } catch (Throwable t) {
            return "";
        }
    }

    // ── Reading state ──────────────────────────────────────────────────

    @JavascriptInterface
    public String getInstalledApps() {
        try {
            PackageManager pm = activity.getPackageManager();
            Intent main = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> found = pm.queryIntentActivities(main, 0);

            final List<String[]> rows = new ArrayList<>();
            Set<String> seen = new HashSet<>();
            for (ResolveInfo ri : found) {
                String pkg = ri.activityInfo.packageName;
                if (pkg.equals(activity.getPackageName()) || !seen.add(pkg)) continue;
                rows.add(new String[] {pkg, String.valueOf(ri.loadLabel(pm))});
            }
            Collections.sort(rows, new Comparator<String[]>() {
                @Override
                public int compare(String[] a, String[] b) {
                    return a[1].compareToIgnoreCase(b[1]);
                }
            });

            JSONArray out = new JSONArray();
            try {
                for (String[] r : rows) {
                    out.put(new JSONObject().put("pkg", r[0]).put("label", r[1]));
                }
            } catch (JSONException ignored) {
                // Fixed keys
            }
            return out.toString();
        } catch (Throwable t) {
            return "[]";
        }
    }

    private static final java.util.Map<String, String> ICON_CACHE =
            new java.util.concurrent.ConcurrentHashMap<>();

    @JavascriptInterface
    public String getAppIcon(String pkg) {
        if (pkg == null || pkg.isEmpty()) return "";
        String cached = ICON_CACHE.get(pkg);
        if (cached != null) return cached;
        try {
            android.graphics.drawable.Drawable d = activity.getPackageManager().getApplicationIcon(pkg);
            int size = 96;
            android.graphics.Bitmap bmp = android.graphics.Bitmap.createBitmap(
                    size, size, android.graphics.Bitmap.Config.ARGB_8888);
            android.graphics.Canvas canvas = new android.graphics.Canvas(bmp);
            d.setBounds(0, 0, size, size);
            d.draw(canvas);
            java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
            bmp.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, out);
            bmp.recycle();
            String uri = "data:image/png;base64,"
                    + android.util.Base64.encodeToString(out.toByteArray(), android.util.Base64.NO_WRAP);
            ICON_CACHE.put(pkg, uri);
            return uri;
        } catch (Throwable t) {
            return "";
        }
    }

    @JavascriptInterface
    public String getStatus() {
        try {
            JSONObject o = new JSONObject();
            try {
                o.put("accessibilityEnabled", isBlockerEnabled());
                NotificationManager nm = ctx().getSystemService(NotificationManager.class);
                o.put("notificationsAllowed", nm != null && nm.areNotificationsEnabled());
                o.put("blockingNow", PrayFirstStore.isBlockingNow(ctx()));
                o.put("adhanFile", AdhanService.hasAdhanFile(ctx()));
            } catch (JSONException ignored) {
                // Fixed keys
            }
            return o.toString();
        } catch (Throwable t) {
            return "{}";
        }
    }

    private boolean isBlockerEnabled() {
        String enabled = Settings.Secure.getString(
                ctx().getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        if (enabled == null) return false;
        ComponentName me = new ComponentName(ctx(), AppBlockerService.class);
        String lower = enabled.toLowerCase(Locale.ROOT);
        return lower.contains(me.flattenToString().toLowerCase(Locale.ROOT))
                || lower.contains(me.flattenToShortString().toLowerCase(Locale.ROOT));
    }

    // ── Saving settings from the website ───────────────────────────────

    @JavascriptInterface
    public void saveConfig(String json) {
        try {
            if (json == null) return;
            PrayFirstStore.saveConfig(ctx(), json);
            PrayFirstScheduler.scheduleNext(ctx());
        } catch (Throwable t) {
            // Safe guard
        }
    }

    @JavascriptInterface
    public void saveSchedule(String json) {
        try {
            if (json == null) return;
            PrayFirstStore.saveSchedule(ctx(), json);
            PrayFirstScheduler.scheduleNext(ctx());
        } catch (Throwable t) {
            // Safe guard
        }
    }

    // ── Setup helpers ──────────────────────────────────────────────────

    @JavascriptInterface
    public void openAccessibilitySettings() {
        try {
            launch(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
        } catch (Throwable ignored) {}
    }

    @JavascriptInterface
    public void requestNotificationPermission() {
        try {
            if (Build.VERSION.SDK_INT >= 33
                    && activity.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                activity.runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        activity.requestPermissions(
                                new String[] {android.Manifest.permission.POST_NOTIFICATIONS},
                                REQ_NOTIFICATIONS);
                    }
                });
                return;
            }
            Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            i.putExtra(Settings.EXTRA_APP_PACKAGE, ctx().getPackageName());
            launch(i);
        } catch (Throwable ignored) {}
    }

    @JavascriptInterface
    public void openBatterySettings() {
        try {
            launch(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
        } catch (Throwable ignored) {}
    }

    // ── Testing ────────────────────────────────────────────────────────

    @JavascriptInterface
    public void startTestWindow(int minutes) {
        try {
            PrayFirstStore.startTestWindow(ctx(), minutes);
            LockGuardService.startIfNeeded(ctx());
        } catch (Throwable ignored) {}
    }

    @JavascriptInterface
    public void testAdhan() {
        try {
            if (!AdhanService.hasAdhanFile(ctx())) return;
            try {
                AdhanService.start(ctx(), "test");
            } catch (RuntimeException ignored) {}
        } catch (Throwable ignored) {}
    }

    @JavascriptInterface
    public void stopAdhan() {
        try {
            AdhanService.stop(ctx());
        } catch (Throwable ignored) {}
    }
}

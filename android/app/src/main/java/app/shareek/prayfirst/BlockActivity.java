package app.shareek.prayfirst;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.text.DateFormat;
import java.util.Date;

/**
 * Shown over a locked app during prayer time.
 */
public class BlockActivity extends Activity {

    static final String EXTRA_PACKAGE = "pkg";
    private static final int EMERGENCY_WAIT_SECONDS = 10;

    private static final String[][] VERSES = {
            {"وَأَقِمِ الصَّلَاةَ لِذِكْرِي", "Establish prayer for My remembrance.", "Ta-Ha 20:14"},
            {"فَاذْكُرُونِي أَذْكُرْكُمْ", "So remember Me; I will remember you.", "Al-Baqarah 2:152"},
            {"إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ",
                    "Indeed, prayer prevents immorality and wrongdoing.", "Al-Ankabut 29:45"},
    };

    private final Handler handler = new Handler(Looper.getMainLooper());
    private TextView countdown;
    private Button emergency;
    private int waitLeft = EMERGENCY_WAIT_SECONDS;
    private String blockedPackage;
    private boolean timed;

    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            long end = PrayFirstStore.blockEndsAt(BlockActivity.this);
            long left = end - System.currentTimeMillis();
            if (left <= 0) {
                finish();
                return;
            }
            if (timed) {
                countdown.setText(String.format("%d:%02d", left / 60_000L, (left / 1000L) % 60L));
            }
            if (emergency != null) {
                if (waitLeft > 0) {
                    emergency.setEnabled(false);
                    emergency.setText("Emergency access in " + waitLeft + "…");
                    waitLeft--;
                } else {
                    emergency.setEnabled(true);
                    emergency.setText("I can't pray now · open for 5 minutes");
                }
            }
            handler.postDelayed(this, 1000L);
        }
    };

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private TextView text(String s, int sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        t.setGravity(Gravity.CENTER);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    private Button pill(String label, int fill, int textColor, int heightDp) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextColor(textColor);
        b.setTextSize(15);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(fill);
        bg.setCornerRadius(dp(16));
        b.setBackground(bg);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(heightDp));
        lp.topMargin = dp(12);
        b.setLayoutParams(lp);
        return b;
    }

    private LinearLayout.LayoutParams gap(int topDp) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(topDp);
        return lp;
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        blockedPackage = getIntent().getStringExtra(EXTRA_PACKAGE);
        PrayFirstStore.Config cfg = PrayFirstStore.loadConfig(this);
        String prayer = PrayFirstStore.activeLabel(this);
        long end = PrayFirstStore.blockEndsAt(this);
        timed = !cfg.untilPrayed || PrayFirstStore.activeEntry(this) == null;

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding(dp(24), dp(52), dp(24), dp(28));

        String[] verse = VERSES[(int) ((System.currentTimeMillis() / 60_000L) % VERSES.length)];
        TextView title = text("Pray first", 32, Color.parseColor("#F1F5F9"), true);
        TextView sub = text(
                timed
                        ? prayer + " time. Apps are paused"
                                + (end > 0 ? " until " + DateFormat.getTimeInstance(DateFormat.SHORT).format(new Date(end)) : "")
                                + "."
                        : "It's time for " + prayer + ". Apps stay paused until you've prayed.",
                15, Color.parseColor("#94A3B8"), false);
        countdown = text(timed ? "" : "حَيَّ عَلَى الصَّلَاة", timed ? 42 : 28,
                Color.parseColor("#F59E0B"), true);

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER);
        card.setPadding(dp(20), dp(20), dp(20), dp(20));
        GradientDrawable cardBg = new GradientDrawable();
        cardBg.setColor(Color.parseColor("#111A2E"));
        cardBg.setStroke(dp(1), Color.parseColor("#243352"));
        cardBg.setCornerRadius(dp(22));
        card.setBackground(cardBg);
        TextView arabic = text(verse[0], 23, Color.parseColor("#F8FAFC"), false);
        arabic.setLineSpacing(0f, 1.3f);
        card.addView(arabic);
        card.addView(text(verse[1], 14, Color.parseColor("#CBD5E1"), false), gap(10));
        card.addView(text(verse[2], 12, Color.parseColor("#F59E0B"), false), gap(6));

        root.addView(title);
        root.addView(sub, gap(10));
        root.addView(countdown, gap(14));
        root.addView(card, gap(18));

        Button prayed = pill("I've prayed", Color.parseColor("#1E3A8A"), Color.WHITE, 54);
        prayed.setTypeface(Typeface.DEFAULT_BOLD);
        prayed.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                PrayFirstStore.markPrayed(BlockActivity.this);
                openBlockedApp();
                finish();
            }
        });
        root.addView(prayed, gap(22));

        Button open = pill("Open Shareek", Color.parseColor("#1E293B"), Color.parseColor("#E2E8F0"), 48);
        open.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                Intent i = new Intent(BlockActivity.this, MainActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                startActivity(i);
                finish();
            }
        });
        root.addView(open);

        if (!cfg.strict) {
            emergency = pill("", Color.TRANSPARENT, Color.parseColor("#94A3B8"), 44);
            emergency.setTextSize(13);
            emergency.setEnabled(false);
            emergency.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    PrayFirstStore.grantEmergency(BlockActivity.this);
                    openBlockedApp();
                    finish();
                }
            });
            root.addView(emergency);
        }

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(Color.parseColor("#0B1120"));
        scroll.addView(root);
        setContentView(scroll);
    }

    private void openBlockedApp() {
        if (blockedPackage == null) return;
        try {
            PackageManager pm = getPackageManager();
            Intent launch = pm.getLaunchIntentForPackage(blockedPackage);
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(launch);
            }
        } catch (RuntimeException ignored) {}
    }

    @Override
    protected void onResume() {
        super.onResume();
        waitLeft = EMERGENCY_WAIT_SECONDS;
        handler.removeCallbacks(tick);
        handler.post(tick);
    }

    @Override
    protected void onPause() {
        handler.removeCallbacks(tick);
        super.onPause();
    }

    @Override
    public void onBackPressed() {
        Intent home = new Intent(Intent.ACTION_MAIN);
        home.addCategory(Intent.CATEGORY_HOME);
        home.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(home);
        finish();
    }
}

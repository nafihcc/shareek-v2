import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/methodology")({
  head: () => ({
    meta: [
      { title: "Methodology — How Shareek Computes Prayer Times" },
      {
        name: "description",
        content:
          "Traditional Shāfiʿī reckoning: Fajr at 20° true dawn, Isha at 18°, Maghrib 4 minutes after visible sunset, and solar transit Dhuhr.",
      },
    ],
  }),
  component: Methodology,
});

function Methodology() {
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-16">
      <p className="text-xs uppercase tracking-[0.16em] text-brand font-semibold">
        The Reckoning
      </p>
      <h1 className="mt-1 text-3xl sm:text-4xl font-semibold text-deep font-display leading-tight">
        How Each Prayer Time Is Computed
      </h1>
      <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
        Shareek calculates solar positions directly in your browser or device from your exact latitude, longitude, and local timezone — without copying from static third-party tables.
      </p>

      <div className="mt-7 space-y-4">
        <Card title="Maghrib · Four Minutes After Visible Sunset">
          Visible sunset (the sun&apos;s upper limb touching the visible horizon at 0.833° refraction) is the standard sunset event. To ensure the entire solar disc has completely disappeared below the horizon, Shareek enters Maghrib a fixed four minutes after visible sunset.
        </Card>
        <Card title="Fajr · True Dawn at 20°">
          Al-fajr al-ṣādiq (the spreading horizontal white light of true dawn) is reckoned at 20° below the astronomical horizon.
        </Card>
        <Card title="Isha · Disappearance of Red Twilight at 18°">
          Isha enters once the red twilight glow fades at 18° below the astronomical horizon.
        </Card>
        <Card title="Asr · Shāfiʿī & Ḥanafī Shadow">
          By default Shareek uses the Shāfiʿī shadow factor (shadow length equals the object plus its noon shadow). You can switch to Ḥanafī (twofold shadow) in Location & Method settings.
        </Card>
        <Card title="Dhuhr · Solar Transit (Zawāl)">
          Dhuhr is computed at the exact meridian solar transit for your longitude and date.
        </Card>
        <Card title="Sunrise & Horizon Dip">
          Sunrise is shown when the sun&apos;s upper limb clears the visible horizon (0.833°). Shareek also reads your elevation and computes the geometric horizon dip (0.0347·√h°) for reference.
        </Card>
      </div>

      <p className="mt-7 text-xs text-muted-foreground leading-relaxed">
        When praying in congregation, always follow your local masjid&apos;s established timetable.
      </p>
    </main>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="glass-panel rounded-2xl p-5 sm:p-6">
      <h2 className="text-base sm:text-lg font-semibold text-deep">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{children}</p>
    </article>
  );
}

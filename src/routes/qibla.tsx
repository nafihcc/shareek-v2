import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Camera, Compass } from "lucide-react";
import { useLocationSettings } from "@/context/location";
import { compassPointName, distanceToKaaba, qiblaBearing } from "@/lib/qibla";

export const Route = createFileRoute("/qibla")({
  head: () => ({
    meta: [
      { title: "Qibla Finder — Compass & AR View | Shareek" },
      {
        name: "description",
        content:
          "Accurate great-circle bearing to the Kaʿbah with live device compass, dial views, and camera AR overlay.",
      },
    ],
  }),
  component: QiblaPage,
});

type CompassStyle = "rose" | "dial" | "needle" | "ar";

interface OrientationEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

function QiblaPage() {
  const { location } = useLocationSettings();
  const bearing = qiblaBearing(location.latitude, location.longitude);
  const distance = distanceToKaaba(location.latitude, location.longitude);
  const [style, setStyle] = useState<CompassStyle>("rose");
  const [heading, setHeading] = useState<number | null>(null);
  const [sensorError, setSensorError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);

  useEffect(() => {
    if (!listening) return;
    const handler = (event: Event) => {
      const e = event as OrientationEvent;
      const webkit = e.webkitCompassHeading;
      if (typeof webkit === "number" && Number.isFinite(webkit)) {
        setHeading(webkit);
      } else if (typeof e.alpha === "number" && Number.isFinite(e.alpha)) {
        setHeading((360 - e.alpha) % 360);
      }
    };
    window.addEventListener("deviceorientationabsolute", handler, true);
    window.addEventListener("deviceorientation", handler, true);
    return () => {
      window.removeEventListener("deviceorientationabsolute", handler, true);
      window.removeEventListener("deviceorientation", handler, true);
    };
  }, [listening]);

  const enableSensor = async () => {
    setSensorError(null);
    const anyOrientation = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    try {
      if (typeof anyOrientation?.requestPermission === "function") {
        const state = await anyOrientation.requestPermission();
        if (state !== "granted") {
          setSensorError("Motion permission was refused.");
          return;
        }
      }
      setListening(true);
    } catch {
      setSensorError("This device does not expose a compass sensor.");
    }
  };

  const relative = heading == null ? bearing : (bearing - heading + 360) % 360;
  const aligned = heading != null && Math.min(relative, 360 - relative) < 5;

  return (
    <main className="max-w-5xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-9 pb-8 sm:pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
            Qibla · القبلة
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-semibold text-deep font-display tracking-tight">
            Direction to the Kaʿbah
          </h1>
        </div>

        {aligned && (
          <div className="px-4 py-2 rounded-full bg-brand text-primary-foreground text-xs font-semibold">
            Aligned with Qibla
          </div>
        )}
      </div>

      <p className="mt-2 text-sm text-muted-foreground max-w-xl">
        From {location.name}: {bearing.toFixed(1)}° ({compassPointName(bearing)}) ·{" "}
        {Math.round(distance).toLocaleString()} km to Makkah. Hold the device flat and away from magnets.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {(
          [
            ["rose", "Compass rose"],
            ["dial", "Classic dial"],
            ["needle", "Minimal needle"],
            ["ar", "AR camera"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setStyle(value)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              style === value
                ? "bg-brand text-primary-foreground border-brand"
                : "bg-panel border-hairline text-deep hover:bg-mist"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 grid lg:grid-cols-5 gap-5 sm:gap-6">
        <div className="lg:col-span-3 glass-panel rounded-3xl p-4 sm:p-6 grid place-items-center min-h-[300px] sm:min-h-[340px] overflow-hidden">
          {style === "ar" ? (
            <ArView relative={relative} aligned={aligned} listening={listening} />
          ) : (
            <CompassGraphic
              style={style}
              relative={relative}
              heading={heading}
              aligned={aligned}
            />
          )}
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="glass-panel rounded-3xl p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              Device Sensor
            </p>
            <p className="mt-2 text-3xl font-semibold text-deep font-display tabular-nums">
              {heading == null ? "—" : `${Math.round(heading)}°`}
              <span className="text-xs font-sans text-muted-foreground ml-2">heading</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">
              Turn {relative <= 180 ? "right" : "left"}{" "}
              {Math.round(relative <= 180 ? relative : 360 - relative)}° to face the Kaʿbah
            </p>
            {!listening && (
              <button
                type="button"
                onClick={enableSensor}
                className="mt-4 w-full inline-flex items-center justify-center gap-2 bg-brand text-primary-foreground text-sm font-semibold px-4 py-3 rounded-2xl hover:bg-brand-soft transition cursor-pointer"
              >
                <Compass className="size-4" />
                <span>Enable live compass</span>
              </button>
            )}
            {sensorError && <p className="mt-2 text-xs text-destructive">{sensorError}</p>}
            {listening && heading == null && (
              <p className="mt-3 text-xs text-muted-foreground">
                Waiting for sensor — move your phone gently in a figure-8 motion to calibrate.
              </p>
            )}
          </div>

          <div className="glass-panel rounded-3xl p-6 text-sm text-muted-foreground leading-relaxed">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              Manual Bearing
            </p>
            <p className="mt-2">
              Face true north and turn{" "}
              <span className="font-semibold text-deep">{bearing.toFixed(1)}°</span> clockwise (
              {compassPointName(bearing)}).
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

function CompassGraphic({
  style,
  relative,
  heading,
  aligned,
}: {
  style: CompassStyle;
  relative: number;
  heading: number | null;
  aligned: boolean;
}) {
  const rotation = heading == null ? 0 : -heading;

  return (
    <div className="relative w-[272px] h-[272px] grid place-items-center">
      {style === "rose" && (
        <div
          className="absolute inset-0 rounded-full border border-hairline bg-surface transition-transform duration-150"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          {Array.from({ length: 72 }).map((_, i) => (
            <div
              key={i}
              className="absolute left-1/2 top-0 origin-bottom"
              style={{ height: "136px", transform: `rotate(${i * 5}deg)` }}
            >
              <div
                className={`mx-auto ${
                  i % 9 === 0 ? "h-3.5 w-0.5 bg-deep/60" : "h-1.5 w-px bg-deep/25"
                }`}
              />
            </div>
          ))}
          {["N", "E", "S", "W"].map((label, i) => (
            <span
              key={label}
              className="absolute left-1/2 top-5 -translate-x-1/2 text-xs font-semibold text-deep/75 origin-[50%_116px]"
              style={{ transform: `rotate(${i * 90}deg)` }}
            >
              {label}
            </span>
          ))}
        </div>
      )}

      {style === "dial" && (
        <div
          className="absolute inset-0 rounded-full transition-transform duration-150"
          style={{
            transform: `rotate(${rotation}deg)`,
            background: "var(--dial-fill)",
            boxShadow: "var(--dial-shadow)",
          }}
        >
          <div className="absolute inset-6 rounded-full bg-panel border border-hairline" />
          {Array.from({ length: 12 }).map((_, i) => (
            <span
              key={i}
              className="absolute left-1/2 top-8 -translate-x-1/2 text-[10px] font-semibold text-muted-foreground origin-[50%_104px] tabular-nums"
              style={{ transform: `rotate(${i * 30}deg)` }}
            >
              {i * 30}
            </span>
          ))}
        </div>
      )}

      {style === "needle" && (
        <div
          className="absolute inset-6 rounded-full border border-dashed border-deep/20 transition-transform duration-150"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          <span className="absolute left-1/2 -top-5 -translate-x-1/2 text-xs font-semibold text-muted-foreground">
            N
          </span>
        </div>
      )}

      {/* Qibla Pointer */}
      <div
        className="absolute inset-0 transition-transform duration-150"
        style={{ transform: `rotate(${relative}deg)` }}
      >
        <div className="absolute left-1/2 top-3 -translate-x-1/2 flex flex-col items-center">
          <div
            className={`size-6 rounded-md border-2 grid place-items-center text-[10px] font-bold ${
              aligned
                ? "bg-brand border-brand text-primary-foreground"
                : "bg-deep border-gold text-gold"
            }`}
          >
            K
          </div>
          <div className={`w-0.5 h-[96px] ${aligned ? "bg-brand" : "bg-gold"}`} />
        </div>
      </div>

      <div
        className={`relative z-10 size-24 rounded-full grid place-items-center text-center border shadow-sm transition-colors ${
          aligned
            ? "bg-brand text-primary-foreground border-brand"
            : "bg-panel text-deep border-hairline"
        }`}
      >
        <div>
          <p className="text-lg font-semibold font-display tabular-nums">
            {Math.round(relative)}°
          </p>
          <p className="text-[10px] uppercase tracking-widest opacity-75">
            {aligned ? "aligned" : "to qibla"}
          </p>
        </div>
      </div>
    </div>
  );
}

function ArView({
  relative,
  aligned,
  listening,
}: {
  relative: number;
  aligned: boolean;
  listening: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (!active) return;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" } })
      .then((s) => {
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          void videoRef.current.play();
        }
      })
      .catch(() => setError("Camera access was refused."));
    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active]);

  if (!active) {
    return (
      <div className="text-center max-w-xs">
        <div className="size-12 rounded-2xl bg-mist text-brand grid place-items-center mx-auto">
          <Camera className="size-6" />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Overlay the Kaʿbah marker onto your camera view. Requires camera and compass access.
        </p>
        <button
          type="button"
          onClick={() => setActive(true)}
          className="mt-4 bg-brand text-primary-foreground text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-brand-soft transition cursor-pointer"
        >
          Open AR View
        </button>
        {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      </div>
    );
  }

  const offset = relative > 180 ? relative - 360 : relative;
  const withinView = Math.abs(offset) < 45;

  return (
    <div className="relative w-full aspect-[3/4] sm:aspect-video rounded-2xl overflow-hidden bg-overlay">
      <video
        ref={videoRef}
        playsInline
        muted
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0">
        {withinView ? (
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 text-center transition-all duration-150"
            style={{ left: `${50 + (offset / 45) * 45}%` }}
          >
            <div className="size-14 rounded-2xl bg-deep border-2 border-gold text-gold font-display text-lg font-bold grid place-items-center mx-auto shadow-lg">
              الكعبة
            </div>
            <p
              className={`mt-2 text-xs font-semibold px-3 py-1 rounded-full ${
                aligned ? "bg-brand text-primary-foreground" : "bg-panel text-deep"
              }`}
            >
              {aligned ? "Facing Qibla" : `${Math.round(Math.abs(offset))}° off`}
            </p>
          </div>
        ) : (
          <div className="absolute inset-x-0 bottom-6 text-center">
            <p className="inline-block bg-panel text-deep text-sm font-semibold px-4 py-2 rounded-full shadow">
              Turn {offset > 0 ? "right →" : "← left"} {Math.round(Math.abs(offset))}°
            </p>
          </div>
        )}
        {!listening && (
          <p className="absolute top-4 inset-x-4 text-center text-xs text-on-overlay bg-overlay/70 rounded-full py-2">
            Enable the live compass for the marker to follow your movement.
          </p>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { isNative } from "@/lib/native";
import { useLocationSettings } from "@/context/location";
import { computePrayerTimes, formatTime, PRAYER_LABELS, type PrayerKey } from "@/lib/prayer-times";

const NOTIFY_KEY = "shareek.notify";
const ALERT_PRAYERS: PrayerKey[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
const REMINDER_MS = 15 * 60_000;

async function getWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator) || !import.meta.env.PROD) return null;
  try {
    return await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}notify-sw.js`);
  } catch {
    return null;
  }
}

async function showAlert(title: string, body: string, tag: string) {
  const icon = `${import.meta.env.BASE_URL}icon-192.png`;
  const reg = await getWorker();
  if (reg) return reg.showNotification(title, { body, tag, icon, badge: icon });
  try {
    new Notification(title, { body, tag, icon });
  } catch {
    /* Unsupported */
  }
}

export function NotificationToggle() {
  const { location, settings } = useLocationSettings();
  const [notify, setNotify] = useState(false);
  const sent = useRef(new Set<string>());

  useEffect(() => {
    if (isNative()) return;
    try {
      setNotify(
        localStorage.getItem(NOTIFY_KEY) === "on" &&
          typeof Notification !== "undefined" &&
          Notification.permission === "granted",
      );
    } catch {
      /* ignore */
    }
    void getWorker();
  }, []);

  useEffect(() => {
    if (!notify || isNative()) return;
    const point = {
      latitude: location.latitude,
      longitude: location.longitude,
      elevation: location.elevation,
      timezone: location.timezone,
      utcOffsetSeconds: location.utcOffsetSeconds,
    };
    const check = () => {
      const now = Date.now();
      const times = computePrayerTimes(new Date(), point, settings).times;
      for (const key of ALERT_PRAYERS) {
        const at = times[key].getTime();
        const day = times[key].toDateString();
        const label = PRAYER_LABELS[key];
        const clock = formatTime(times[key], false, location.timezone);
        const before = `${day}-${key}-pre`;
        if (now >= at - REMINDER_MS && now < at - REMINDER_MS + 120_000 && !sent.current.has(before)) {
          sent.current.add(before);
          void showAlert(`${label} in 15 minutes`, `${label} begins at ${clock} in ${location.name}.`, before);
        }
        const on = `${day}-${key}-on`;
        if (now >= at && now < at + 120_000 && !sent.current.has(on)) {
          sent.current.add(on);
          void showAlert(`It's time for ${label}`, `${label} has begun (${clock}) in ${location.name}.`, on);
        }
      }
    };
    check();
    const id = setInterval(check, 25_000);
    return () => clearInterval(id);
  }, [notify, location, settings]);

  if (isNative()) return null;

  const toggleNotify = async () => {
    if (notify) {
      setNotify(false);
      try {
        localStorage.setItem(NOTIFY_KEY, "off");
      } catch {
        /* ignore */
      }
      return;
    }
    if (!("Notification" in window)) return;
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return;
    setNotify(true);
    try {
      localStorage.setItem(NOTIFY_KEY, "on");
    } catch {
      /* ignore */
    }
    void showAlert(
      "Prayer alerts enabled",
      "You'll receive alerts 15 minutes before and at each prayer.",
      "shareek-welcome",
    );
  };

  return (
    <button
      type="button"
      onClick={toggleNotify}
      aria-label={notify ? "Turn off prayer alerts" : "Turn on prayer alerts"}
      title={notify ? "Prayer alerts on" : "Turn on prayer alerts"}
      className={`size-9 rounded-full border border-hairline bg-panel grid place-items-center transition cursor-pointer shrink-0 ${
        notify ? "text-brand border-brand/40" : "text-muted-foreground hover:text-deep hover:bg-mist"
      }`}
    >
      {notify ? <Bell className="size-4" /> : <BellOff className="size-4" />}
    </button>
  );
}

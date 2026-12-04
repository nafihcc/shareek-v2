/**
 * Bridge to the Shareek Android app.
 *
 * The APK (see /android) hosts this site in a WebView and exposes a
 * `ShareekNative` object. In an ordinary browser that object does not exist,
 * so every helper here degrades to a harmless no-op.
 */

export interface InstalledApp {
  pkg: string;
  label: string;
}

export interface NativeStatus {
  accessibilityEnabled: boolean;
  notificationsAllowed: boolean;
  blockingNow: boolean;
  adhanFile: boolean;
}

export interface NativeLocationFix {
  latitude: number;
  longitude: number;
  altitude?: number | null;
}

interface NativeBridge {
  getInstalledApps(): string;
  getAppIcon(pkg: string): string;
  getStatus(): string;
  getLastKnownLocation?: () => string;
  saveConfig(json: string): void;
  saveSchedule(json: string): void;
  openAccessibilitySettings(): void;
  requestNotificationPermission(): void;
  openBatterySettings(): void;
  startTestWindow(minutes: number): void;
  testAdhan(): void;
  stopAdhan(): void;
}

declare global {
  interface Window {
    ShareekNative?: NativeBridge;
  }
}

export function isNative(): boolean {
  return typeof window !== "undefined" && typeof window.ShareekNative !== "undefined";
}

function safe<T>(call: (bridge: NativeBridge) => T, fallback: T): T {
  try {
    const bridge = window.ShareekNative;
    if (!bridge) return fallback;
    return call(bridge);
  } catch {
    return fallback;
  }
}

function parse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getNativeLocation(): NativeLocationFix | null {
  const raw = safe((b) => (b.getLastKnownLocation ? b.getLastKnownLocation() : ""), "");
  const parsed = parse<NativeLocationFix | null>(raw, null);
  if (
    parsed &&
    typeof parsed.latitude === "number" &&
    typeof parsed.longitude === "number" &&
    Number.isFinite(parsed.latitude) &&
    Number.isFinite(parsed.longitude)
  ) {
    return parsed;
  }
  return null;
}

export function getInstalledApps(): InstalledApp[] {
  return parse<InstalledApp[]>(safe((b) => b.getInstalledApps(), ""), []);
}

export function getNativeStatus(): NativeStatus | null {
  return parse<NativeStatus | null>(safe((b) => b.getStatus(), ""), null);
}

export function getAppIcon(pkg: string): string {
  return safe((b) => b.getAppIcon(pkg), "");
}

export function nativeSaveConfig(json: string): void {
  safe((b) => b.saveConfig(json), undefined);
}

export function nativeSaveSchedule(json: string): void {
  safe((b) => b.saveSchedule(json), undefined);
}

export function nativeOpenAccessibilitySettings(): void {
  safe((b) => b.openAccessibilitySettings(), undefined);
}

export function nativeRequestNotifications(): void {
  safe((b) => b.requestNotificationPermission(), undefined);
}

export function nativeOpenBatterySettings(): void {
  safe((b) => b.openBatterySettings(), undefined);
}

export function nativeStartTestWindow(minutes: number): void {
  safe((b) => b.startTestWindow(minutes), undefined);
}

export function nativeTestAdhan(): void {
  safe((b) => b.testAdhan(), undefined);
}

export function nativeStopAdhan(): void {
  safe((b) => b.stopAdhan(), undefined);
}

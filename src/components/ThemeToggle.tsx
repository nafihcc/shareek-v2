import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const THEME_KEY = "shareek.theme";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    let pref: string | null = null;
    try {
      pref = localStorage.getItem(THEME_KEY) ?? localStorage.getItem("faiz.theme");
    } catch {
      /* ignore */
    }
    const enabled = pref === "dark";
    document.documentElement.classList.toggle("dark", enabled);
    setDark(enabled);
  }, []);

  const toggle = () => {
    const enabled = !dark;
    document.documentElement.classList.toggle("dark", enabled);
    setDark(enabled);
    try {
      localStorage.setItem(THEME_KEY, enabled ? "dark" : "light");
    } catch {
      /* ignore */
    }
  };

  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="menu-btn neu-pill size-9 rounded-full grid place-items-center text-muted-foreground hover:text-deep cursor-pointer shrink-0"
    >
      {dark ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4" />}
    </button>
  );
}

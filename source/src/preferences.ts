import { useSyncExternalStore } from "react";

type Language = "fa" | "en";
type Theme = "light" | "dark";

const languageKey = "nova.language";
const themeKey = "nova.theme";
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
const listeners = new Set<() => void>();

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The current tab still works if browser storage is unavailable.
  }
}

const savedTheme = read(themeKey);
let followsSystem = savedTheme !== "light" && savedTheme !== "dark";

function systemPreference(): Theme {
  return systemTheme.matches ? "dark" : "light";
}

let preferences: { language: Language; theme: Theme } = {
  language: read(languageKey) === "en" ? "en" : "fa",
  theme: savedTheme === "light" || savedTheme === "dark"
    ? savedTheme
    : systemPreference()
};

function apply() {
  const root = document.documentElement;
  root.lang = preferences.language;
  root.dir = preferences.language === "fa" ? "rtl" : "ltr";
  root.dataset.theme = preferences.theme;
}

function publish(next: typeof preferences) {
  preferences = next;
  apply();
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function getSnapshot() {
  return preferences;
}

apply();

window.addEventListener("storage", event => {
  if (event.key === languageKey && (event.newValue === "fa" || event.newValue === "en")) {
    publish({ ...preferences, language: event.newValue });
  }
  if (event.key === themeKey && (event.newValue === "light" || event.newValue === "dark")) {
    followsSystem = false;
    publish({ ...preferences, theme: event.newValue });
  }
});

systemTheme.addEventListener("change", () => {
  if (followsSystem) {
    publish({ ...preferences, theme: systemPreference() });
  }
});

export function usePreferences() {
  const current = useSyncExternalStore(subscribe, getSnapshot);
  const locale = current.language === "fa" ? "fa-IR" : "en-US";

  return {
    ...current,
    number: (value: number) => new Intl.NumberFormat(locale).format(value),
    // همهٔ قیمت‌ها به تومان ذخیره می‌شوند.
    money: (toman: number) =>
      current.language === "fa"
        ? `${new Intl.NumberFormat(locale).format(toman)} تومان`
        : `${new Intl.NumberFormat(locale).format(toman)} Toman`,
    setLanguage(language: Language) {
      save(languageKey, language);
      publish({ ...preferences, language });
    },
    setTheme(theme: Theme) {
      followsSystem = false;
      save(themeKey, theme);
      publish({ ...preferences, theme });
    }
  };
}

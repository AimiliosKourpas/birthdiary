// Theme handling shared by the no-flash script in app/layout.tsx and the
// ThemeToggle component.

export type ThemeChoice = 'light' | 'dark' | 'system';

export const THEME_STORAGE_KEY = 'theme';

/** Browser toolbar / PWA status bar colour for each theme (the page background). */
export const THEME_COLORS = { light: '#f7f4fe', dark: '#130e1f' } as const;

export function isThemeChoice(value: unknown): value is ThemeChoice {
  return value === 'light' || value === 'dark' || value === 'system';
}

/** The saved choice; "system" when nothing (or something invalid) is saved. */
export function readThemeChoice(): ThemeChoice {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeChoice(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

export function resolvesToDark(choice: ThemeChoice): boolean {
  if (choice === 'dark') return true;
  if (choice === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Applies a choice to the page: the .dark class, native controls and the toolbar colour. */
export function applyTheme(choice: ThemeChoice) {
  const dark = resolvesToDark(choice);
  const root = document.documentElement;

  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';

  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', dark ? THEME_COLORS.dark : THEME_COLORS.light);
}

export function saveThemeChoice(choice: ThemeChoice) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // Private mode or blocked storage: the theme still applies for this visit.
  }
}

/**
 * Runs in <head> before the first paint, so the right theme is on the
 * page from the very first frame (no light flash for dark-mode users).
 * It must stay self-contained: it is inlined as a string, so it cannot
 * call the functions above.
 */
export const themeInitScript = `(function(){try{var c=localStorage.getItem('${THEME_STORAGE_KEY}');var d=c==='dark'||(c!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light';var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',d?'${THEME_COLORS.dark}':'${THEME_COLORS.light}');}catch(e){}})();`;

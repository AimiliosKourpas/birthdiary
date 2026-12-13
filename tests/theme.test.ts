import { describe, expect, it } from 'vitest';
import { isThemeChoice, THEME_COLORS, THEME_STORAGE_KEY, themeInitScript } from '@/lib/theme';

// Runs the inline no-flash script against a minimal fake page.
function runInitScript(stored: string | null, deviceIsDark: boolean) {
  const classes = new Set<string>();
  const style: Record<string, string> = {};
  const meta = { content: '' };

  const fakeWindow = {
    matchMedia: () => ({ matches: deviceIsDark }),
  };
  const fakeDocument = {
    documentElement: {
      classList: {
        toggle: (name: string, on: boolean) => (on ? classes.add(name) : classes.delete(name)),
      },
      style,
    },
    querySelector: () => ({
      setAttribute: (_name: string, value: string) => {
        meta.content = value;
      },
    }),
  };
  const fakeStorage = {
    getItem: (key: string) => (key === THEME_STORAGE_KEY ? stored : null),
  };

  new Function('window', 'document', 'localStorage', themeInitScript)(
    fakeWindow,
    fakeDocument,
    fakeStorage
  );

  return { dark: classes.has('dark'), colorScheme: style.colorScheme, themeColor: meta.content };
}

describe('theme init script', () => {
  it('follows the device when nothing is saved', () => {
    expect(runInitScript(null, true).dark).toBe(true);
    expect(runInitScript(null, false).dark).toBe(false);
  });

  it('follows the device when "system" is saved', () => {
    expect(runInitScript('system', true).dark).toBe(true);
    expect(runInitScript('system', false).dark).toBe(false);
  });

  it('a saved choice wins over the device', () => {
    expect(runInitScript('dark', false).dark).toBe(true);
    expect(runInitScript('light', true).dark).toBe(false);
  });

  it('treats an invalid saved value as system', () => {
    expect(runInitScript('banana', true).dark).toBe(true);
    expect(runInitScript('banana', false).dark).toBe(false);
  });

  it('sets native control colours and the toolbar colour to match', () => {
    expect(runInitScript('dark', false)).toEqual({
      dark: true,
      colorScheme: 'dark',
      themeColor: THEME_COLORS.dark,
    });
    expect(runInitScript('light', true)).toEqual({
      dark: false,
      colorScheme: 'light',
      themeColor: THEME_COLORS.light,
    });
  });

  it('never throws when storage is blocked', () => {
    const blocked = () => {
      new Function('window', 'document', 'localStorage', themeInitScript)(
        {},
        {},
        {
          getItem: () => {
            throw new Error('blocked');
          },
        }
      );
    };

    expect(blocked).not.toThrow();
  });
});

describe('isThemeChoice', () => {
  it('accepts only the three themes', () => {
    expect(isThemeChoice('light')).toBe(true);
    expect(isThemeChoice('dark')).toBe(true);
    expect(isThemeChoice('system')).toBe(true);
    expect(isThemeChoice('auto')).toBe(false);
    expect(isThemeChoice(null)).toBe(false);
  });
});

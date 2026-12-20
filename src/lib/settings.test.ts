// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from "./settings";

const KEY = "textorcist:settings";

describe("settings", () => {
  beforeEach(() => localStorage.clear());

  it("returns defaults when nothing is stored", () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("migrates legacy keySoundEnabled=true to the typewriter pack", () => {
    localStorage.setItem(KEY, JSON.stringify({ keySoundEnabled: true, errorSoundEnabled: true }));
    const s = loadSettings();
    expect(s.keySound).toBe("typewriter");
    expect(s.errorSoundEnabled).toBe(true);
    expect("keySoundEnabled" in s).toBe(false);
  });

  it("legacy keySoundEnabled=false keeps sound off", () => {
    localStorage.setItem(KEY, JSON.stringify({ keySoundEnabled: false }));
    expect(loadSettings().keySound).toBe("off");
  });

  it("explicit keySound wins over legacy flag", () => {
    localStorage.setItem(KEY, JSON.stringify({ keySoundEnabled: true, keySound: "thock" }));
    expect(loadSettings().keySound).toBe("thock");
  });

  it("round-trips through save/load", () => {
    const s = { ...DEFAULT_SETTINGS, keySound: "bubble" as const, soundVolume: 30, focusMode: true };
    saveSettings(s);
    expect(loadSettings()).toEqual(s);
  });
});

import { expect, openPage, settle } from "./accessibility-helpers.mjs";

// Use a short PCM source so this control check also works on browser builds
// without an AAC decoder. The published recording has its own playback check.
function silentAudio() {
  const sampleCount = 8_000 * 10;
  const wave = Buffer.alloc(44 + sampleCount, 128);
  wave.write("RIFF", 0);
  wave.writeUInt32LE(wave.length - 8, 4);
  wave.write("WAVEfmt ", 8);
  wave.writeUInt32LE(16, 16);
  wave.writeUInt16LE(1, 20);
  wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(8_000, 24);
  wave.writeUInt32LE(8_000, 28);
  wave.writeUInt16LE(1, 32);
  wave.writeUInt16LE(8, 34);
  wave.write("data", 36);
  wave.writeUInt32LE(sampleCount, 40);
  return `data:audio/wav;base64,${wave.toString("base64")}`;
}

export async function readRideVoiceContrast(toggle) {
  return toggle.evaluate(button => {
    const icon = button.querySelector(".media-toggle-icon");
    const glyphs = [...icon.querySelectorAll("path")].filter(path => getComputedStyle(path).display !== "none");
    const background = getComputedStyle(icon).backgroundColor;
    const foreground = glyphs[0] ? getComputedStyle(glyphs[0]).fill : "transparent";
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    const luminance = color => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
      if (alpha !== 255) return NaN;
      const linear = value => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
    };
    const fg = luminance(foreground);
    const bg = luminance(background);
    const style = getComputedStyle(button);
    return {
      glyph: glyphs.length === 1 ? glyphs[0].getAttribute("class") : null,
      ratio: (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05),
      hover: button.matches(":hover"),
      focus: button.matches(":focus-visible"),
      outline: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0,
    };
  });
}

export async function checkRideVoiceContrast(browser, browserName, origin) {
  const results = [];
  for (const theme of ["light", "dark"]) {
    const { context, page } = await openPage(browser, origin, {
      colorScheme: theme,
      date: "2026-12-03T10:00:00+04:00",
      path: `/?a11y=voice&theme=${theme}#race-day-02`,
      viewport: { width: 1440, height: 900 },
    });
    try {
      const homepage = page.locator("[data-race-homepage-mode]");
      if (await homepage.getAttribute("data-race-homepage-mode") === "preparation") return [];
      const episode = page.locator("#race-day-02");
      const toggle = episode.locator("[data-voice-toggle]");
      await toggle.waitFor({ state: "visible" });
      await episode.locator("audio").evaluate((audio, source) => { audio.src = source; }, silentAudio());
      const playLabel = await toggle.getAttribute("aria-label");
      const pauseLabel = await toggle.getAttribute("data-pause-label");
      expect(playLabel && pauseLabel && playLabel !== pauseLabel,
        `${browserName} ${theme}: play and pause need distinct accessible names`);
      const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
      let minimum = Infinity;

      for (const glyph of ["play", "pause"]) {
        await toggle.evaluate(button => button.blur());
        await page.mouse.move(0, 0);
        await checkState(glyph, false, false);
        await toggle.hover();
        await checkState(glyph, true, false);
        await page.mouse.move(0, 0);
        await episode.locator("[data-lab-next]").focus();
        await page.keyboard.press(tab);
        await checkState(glyph, false, true);
        await toggle.hover();
        await checkState(glyph, true, true);
        await page.keyboard.press("Enter");
        const shouldPlay = glyph === "play";
        await page.waitForFunction(playing => {
          const button = document.querySelector("#race-day-02 [data-voice-toggle]");
          return button?.dataset.playing === String(playing);
        }, shouldPlay);
        const accessibleName = await toggle.getAttribute("aria-label");
        expect(accessibleName === (shouldPlay ? pauseLabel : playLabel),
          `${browserName} ${theme}: the accessible name must follow play and pause`);
      }
      results.push(`${browserName} ${theme} ride voice: min contrast ${minimum.toFixed(2)}:1, focus visible`);

      async function checkState(glyph, hover, focus) {
        await settle(page);
        const state = await readRideVoiceContrast(toggle);
        const label = `${browserName} ${theme} ${glyph}: hover=${hover}, focus=${focus}`;
        expect(state.hover === hover && state.focus === focus, `${label}: interaction state ${JSON.stringify(state)}`);
        expect(state.glyph === `media-toggle-icon__${glyph}`, `${label}: incorrect or missing glyph`);
        expect(state.ratio >= 3, `${label}: glyph contrast ${state.ratio.toFixed(2)}:1 is below 3:1`);
        expect(state.outline === focus, `${label}: incorrect keyboard focus outline`);
        minimum = Math.min(minimum, state.ratio);
      }
    } finally {
      await context.close();
    }
  }
  return results;
}

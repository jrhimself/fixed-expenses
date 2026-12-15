import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const manifest = JSON.parse(readFileSync(join(pub, 'manifest.webmanifest'), 'utf8'));
const html = readFileSync(join(pub, 'index.html'), 'utf8');

// Width and height straight from the PNG header, so the test needs no image package.
function pngMaat(bestand) {
  const b = readFileSync(bestand);
  expect(b.subarray(1, 4).toString('ascii')).toBe('PNG');
  return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
}

describe('the manifest', () => {
  it('describes an app that opens on its own', () => {
    expect(manifest).toMatchObject({ id: '/', start_url: '/', scope: '/', display: 'standalone', name: 'Vaste lasten' });
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);
  });
  it('has the colour of the header, also in the page', () => {
    expect(manifest.theme_color).toBe('#0A2129');
    expect(manifest.background_color).toBe('#0A2129');
    expect(html).toContain(`<meta name="theme-color" content="${manifest.theme_color}">`);
  });
  it('lists icons of 192 and 512 pixels and a maskable one, and they exist in that size', () => {
    const maten = manifest.icons.map((i) => i.sizes);
    expect(maten).toContain('192x192');
    expect(maten).toContain('512x512');
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
    for (const icoon of manifest.icons) {
      const bestand = join(pub, icoon.src);
      expect(existsSync(bestand), icoon.src).toBe(true);
      expect(pngMaat(bestand), icoon.src).toBe(icoon.sizes);
    }
  });
});

describe('the page head', () => {
  it('links the manifest with credentials: behind Cloudflare Access a fetch without the cookie gets the sign-in page', () => {
    expect(html).toMatch(/<link rel="manifest" href="manifest\.webmanifest" crossorigin="use-credentials">/);
  });
  it('has an icon for the iPhone home screen of 180 pixels', () => {
    const m = html.match(/<link rel="apple-touch-icon" href="([^"?]+)/);
    expect(m).not.toBeNull();
    expect(pngMaat(join(pub, m[1]))).toBe('180x180');
  });
  it('lets the app run under a light clock on iOS, with the strip that keeps the blur away', () => {
    expect(html).toContain('<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">');
    expect(html).toContain('<div class="statusband" aria-hidden="true"></div>');
  });
  it('gives the installed app the full screen height, not 100dvh that iOS makes one status bar short', () => {
    const css = readFileSync(join(pub, 'style.css'), 'utf8');
    const blok = css.match(/@media \(display-mode: standalone\) \{([^@]*?)\n\}/);
    expect(blok).not.toBeNull();
    expect(blok[1]).toContain('html, body, .app { height: 100vh; }');
  });
  it('loads every file with the version of the app', () => {
    const versie = JSON.parse(readFileSync(join(pub, '..', 'package.json'), 'utf8')).version;
    const gevonden = [...html.matchAll(/\?v=([0-9.]+)/g)].map((m) => m[1]);
    expect(gevonden.length).toBeGreaterThan(0);
    expect(new Set(gevonden)).toEqual(new Set([versie]));
    const app = readFileSync(join(pub, 'app.js'), 'utf8');
    expect(app).toContain(`const VERSIE = '${versie}';`);
    // The modules it loads carry it too: a new app.js with an old logica.js from the cache would not start.
    expect([...app.matchAll(/^import .* from '(.+)';/gm)].map((m) => m[1])).toEqual([`./logica.js?v=${versie}`, `./i18n.js?v=${versie}`]);
  });
});

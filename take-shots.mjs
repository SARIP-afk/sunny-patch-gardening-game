// Take the four Sunny Patch screenshots with Playwright's bundled Chromium at a pinned
// 1280x720 viewport. Serves game/ on a local port, waits for window.__shotReady, then
// saves a JPEG per scene, lowering quality until each file is at most 256 KiB.
// Run from the entry root: node take-shots.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = fileURLToPath(new URL('.', import.meta.url));
const PORT = 8901;
const SHOTS = [
  { name: '1-start.jpg', query: '?shot=start&seed=1' },
  { name: '2-play.jpg', query: '?shot=play&seed=1' },
  { name: '3-harvest.jpg', query: '?shot=end&seed=1' },
  { name: '4-final.jpg', query: '?shot=final&seed=1' },
];
const MAX_BYTES = 262144;

const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: here, stdio: 'pipe' });
await new Promise((resolve) => {
  const timer = setTimeout(resolve, 3000);
  server.stdout.on('data', () => { clearTimeout(timer); resolve(); });
});

const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium-1187/chrome-linux/chrome`,
  args: ['--no-sandbox', '--disable-gpu-sandbox', '--enable-unsafe-swiftshader'],
});
try {
  for (const shot of SHOTS) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.goto(`http://localhost:${PORT}/${shot.query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 30000 });
    await page.waitForTimeout(300);
    let quality = 85;
    let buffer = await page.screenshot({ type: 'jpeg', quality });
    while (buffer.length > MAX_BYTES && quality > 40) {
      quality -= 10;
      buffer = await page.screenshot({ type: 'jpeg', quality });
    }
    const outPath = join(here, 'screenshots', shot.name);
    mkdirSync(join(here, 'screenshots'), { recursive: true });
    writeFileSync(outPath, buffer);
    console.log(`${shot.name}: ${buffer.length} bytes (quality ${quality})${errors.length ? ` ERRORS: ${errors.join(' | ')}` : ''}`);
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
console.log('done');

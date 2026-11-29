// Live play-test for Clash of Embers (headless Playwright Chromium).
// Serves game/ on :8080 first (run `node serve.ts` in the repo root).
// Loads the game, starts it, and proves keyboard + mouse input change the
// fight state, health bars drop, a round ends with a winner, and zero
// console errors occur.
// Run with: NODE_PATH=/tmp/pwtest/node_modules node playtest.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright-core');

const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});
page.on('pageerror', (err) => errors.push(String(err)));

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail ?? '' });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail ? '  (' + detail + ')' : ''));
}

await page.goto('http://localhost:8080/', { waitUntil: 'load' });
await page.waitForTimeout(800);
check('title screen shown', await page.evaluate(() => window.__game.screen === 'title'));

// Mouse: click the FIGHT button.
await page.mouse.click(640, 585);
await page.waitForTimeout(300);
check('mouse click starts the match', await page.evaluate(() => window.__game.screen === 'intro' || window.__game.screen === 'fight'));

// Wait for the intro banner to clear, then fight.
await page.waitForFunction(() => window.__game.screen === 'fight', { timeout: 10000 });
check('fight screen reached', true);

// P1 walks right toward P2.
const x0 = await page.evaluate(() => ({ p1: window.__game.p1x, p2: window.__game.p2x }));
await page.keyboard.down('KeyD');
await page.waitForTimeout(1200);
await page.keyboard.up('KeyD');
const x1 = await page.evaluate(() => window.__game.p1x);
check('P1 walks right', x1 > x0.p1 + 30, 'p1x ' + x0.p1.toFixed(0) + ' -> ' + x1.toFixed(0));

// P2 walks left toward P1.
await page.keyboard.down('ArrowLeft');
await page.waitForTimeout(900);
await page.keyboard.up('ArrowLeft');
const x2 = await page.evaluate(() => window.__game.p2x);
check('P2 walks left', x2 < x0.p2 - 20, 'p2x ' + x0.p2.toFixed(0) + ' -> ' + x2.toFixed(0));

// Put the fighters in range before each attack probe (knockback from the
// previous probe moves them apart, and a jab only reaches 78px).
async function closeUp() {
  await waitFree();
  await page.evaluate(() => {
    const m = window.__game.match;
    m.p1.x = 560; m.p2.x = 700;
    m.p1.state = 'idle'; m.p2.state = 'idle';
    m.p1.y = 600; m.p2.y = 600;
  });
  await page.waitForTimeout(100);
}

// Trade blows at close range: P1 jab, P2 kick.
await closeUp();
const hp0 = await page.evaluate(() => ({ p1: window.__game.p1health, p2: window.__game.p2health }));
await page.keyboard.press('KeyF');
await page.waitForTimeout(400);
await page.keyboard.press('Period');
await page.waitForTimeout(600);
const hp1 = await page.evaluate(() => ({ p1: window.__game.p1health, p2: window.__game.p2health }));
check('P1 jab damages P2', hp1.p2 < hp0.p2, 'p2 hp ' + hp0.p2 + ' -> ' + hp1.p2);
check('P2 kick damages P1', hp1.p1 < hp0.p1, 'p1 hp ' + hp0.p1 + ' -> ' + hp1.p1);

// Wait until both fighters are free (idle/block) before the next probe —
// headless rAF runs slower than 60fps, so wall-clock waits are not enough.
async function waitFree() {
  await page.waitForFunction(() => {
    const m = window.__game.match;
    return (m.p1.state === 'idle' || m.p1.state === 'block') && (m.p2.state === 'idle' || m.p2.state === 'block');
  }, { timeout: 15000 });
}

// Blocking: P2 holds block while P1 jabs; damage should be chip only (1).
await closeUp();
await page.keyboard.down('ArrowDown');
await page.waitForFunction(() => window.__game.p2state === 'block', { timeout: 5000 });
const hpB0 = await page.evaluate(() => window.__game.p2health);
await page.keyboard.press('KeyF');
await page.waitForTimeout(1200);
await page.keyboard.up('ArrowDown');
const hpB1 = await page.evaluate(() => window.__game.p2health);
check('block reduces damage to chip', hpB0 - hpB1 === 1, 'p2 hp ' + hpB0 + ' -> ' + hpB1);

// Force a KO: set P2 health low via the match object, then jab.
await closeUp();
await page.evaluate(() => { window.__game.match.p2.health = 3; });
await page.keyboard.press('KeyF');
await page.waitForFunction(() => window.__game.screen === 'roundEnd' || window.__game.screen === 'matchEnd', { timeout: 15000 });
check('round ends on KO', await page.evaluate(() => window.__game.p1rounds === 1));
check('winner recorded', await page.evaluate(() => window.__game.screen === 'roundEnd'));
await page.waitForFunction(() => window.__game.screen === 'fight', { timeout: 30000 });
check('round 2 starts after KO', await page.evaluate(() => window.__game.round === 2));

check('zero console errors', errors.length === 0, errors.join(' | '));

await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0 ? 'ALL PLAY-TESTS PASSED' : failed + ' PLAY-TEST(S) FAILED');
process.exit(failed === 0 ? 0 : 1);

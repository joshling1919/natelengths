import { chromium } from 'playwright';

async function main() {
  const browser = await chromium.launch();
  // Desktop-sized viewport to see centering issue
  const context = await browser.newContext({
    viewport: { width: 1470, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto('http://localhost:5173/dev', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  // Click Play
  await page.click('text=Play');
  await page.waitForTimeout(300);

  // Click Start Game
  await page.click('text=Start Game');
  await page.waitForTimeout(300);

  // Type clue and submit
  await page.fill('input[placeholder="Type your clue..."]', 'TEST');
  await page.click('text=Submit Clue');
  await page.waitForTimeout(300);

  // Screenshot guess phase at desktop width
  await page.screenshot({ path: 'planning/screenshots/debug-desktop-guess.png' });
  console.log('Saved desktop guess screenshot');

  await browser.close();
}
main().catch(console.error);

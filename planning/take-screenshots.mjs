import { chromium } from 'playwright';

const SCREENS = ['home', 'lobby', 'clue', 'guess', 'opposing', 'reveal', 'final'];

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  // Navigate to dev walkthrough
  await page.goto('http://localhost:5173/dev', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  // Screenshot home
  await page.screenshot({ path: 'planning/screenshots/01-home.png' });
  console.log('1/7: home');

  // Click Play to go to lobby
  await page.click('text=Play');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'planning/screenshots/02-lobby.png' });
  console.log('2/7: lobby');

  // Click Start Game to go to clue
  await page.click('text=Start Game');
  await page.waitForTimeout(300);

  // Type a clue and submit
  await page.fill('input[placeholder="Type your clue..."]', 'KARAOKE');
  await page.screenshot({ path: 'planning/screenshots/03-clue.png' });
  console.log('3/7: clue giver');

  await page.click('text=Submit Clue');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'planning/screenshots/04-guess.png' });
  console.log('4/7: guess');

  // Click I'm Ready (will auto-advance to opposing after 800ms)
  await page.click("text=I'm Ready");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'planning/screenshots/05-opposing.png' });
  console.log('5/7: opposing');

  // Click Left for opposing guess
  await page.click('text=← Left');
  await page.waitForTimeout(1500); // wait for reveal animation
  await page.screenshot({ path: 'planning/screenshots/06-reveal.png' });
  console.log('6/7: reveal');

  // Fast-forward to final: play remaining rounds quickly
  // For screenshot purposes, just click through
  for (let i = 0; i < 9; i++) {
    // Next Round
    const nextBtn = page.locator('text=Next Round');
    if (await nextBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
      await nextBtn.click();
      await page.waitForTimeout(200);
      // Type clue
      const input = page.locator('input[placeholder="Type your clue..."]');
      if (await input.isVisible({ timeout: 500 }).catch(() => false)) {
        await input.fill('TEST');
        await page.click('text=Submit Clue');
        await page.waitForTimeout(200);
      }
      // Ready
      const readyBtn = page.locator("text=I'm Ready");
      if (await readyBtn.isVisible({ timeout: 500 }).catch(() => false)) {
        await readyBtn.click();
        await page.waitForTimeout(1000);
      }
      // Opposing
      const leftBtn = page.locator('text=← Left');
      if (await leftBtn.isVisible({ timeout: 500 }).catch(() => false)) {
        await leftBtn.click();
        await page.waitForTimeout(500);
      }
    }
  }

  // Should be at final score now or close
  const finalBtn = page.locator('text=Final Score');
  if (await finalBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
    await finalBtn.click();
    await page.waitForTimeout(1500);
  }
  await page.screenshot({ path: 'planning/screenshots/07-final.png' });
  console.log('7/7: final');

  await browser.close();
  console.log('Done! Screenshots saved to planning/screenshots/');
}

main().catch(console.error);

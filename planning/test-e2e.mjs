import { chromium } from 'playwright';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const BASE = 'http://localhost:5173';

  // --- Player 1: Create game ---
  console.log('\n=== Player 1: Creating game ===');
  const ctx1 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p1 = await ctx1.newPage();
  await p1.goto(BASE, { waitUntil: 'networkidle' });
  await p1.waitForTimeout(500);

  // Click Create Game
  const createBtn = p1.locator('text=Create Game');
  if (await createBtn.isVisible({ timeout: 3000 })) {
    await createBtn.click();
    await p1.waitForTimeout(300);
  }

  // Pick emoji and enter name
  await p1.fill('input[placeholder="Your name"]', 'Josh');
  await p1.waitForTimeout(200);

  // Click Create button
  const createSubmit = p1.locator('button:has-text("Create")');
  await createSubmit.click();
  await p1.waitForTimeout(1000);

  // Get room code from URL
  const url1 = p1.url();
  const roomCode = url1.split('/game/')[1];
  console.log('Room code:', roomCode);

  if (!roomCode) {
    console.log('ERROR: No room code. Current URL:', url1);
    await p1.screenshot({ path: 'planning/screenshots/e2e-error.png' });
    const consoleMessages = [];
    p1.on('console', msg => consoleMessages.push(msg.text()));
    await p1.waitForTimeout(1000);
    console.log('Console:', consoleMessages.slice(-5));
    await browser.close();
    return;
  }

  await p1.screenshot({ path: 'planning/screenshots/e2e-01-lobby-host.png' });
  console.log('Player 1 in lobby');

  // --- Player 2: Join game ---
  console.log('\n=== Player 2: Joining ===');
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p2 = await ctx2.newPage();
  await p2.goto(BASE, { waitUntil: 'networkidle' });
  await p2.waitForTimeout(500);

  const joinBtn = p2.locator('text=Join Game');
  await joinBtn.click();
  await p2.waitForTimeout(300);
  await p2.fill('input[placeholder="Your name"]', 'Nathan');
  await p2.fill('input[placeholder="Room code"]', roomCode);
  const joinSubmit = p2.locator('button:has-text("Join")');
  await joinSubmit.click();
  await p2.waitForTimeout(1000);
  await p2.screenshot({ path: 'planning/screenshots/e2e-02-lobby-p2.png' });
  console.log('Player 2 in lobby');

  // --- Player 3: Join game ---
  console.log('\n=== Player 3: Joining ===');
  const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p3 = await ctx3.newPage();
  await p3.goto(BASE, { waitUntil: 'networkidle' });
  await p3.waitForTimeout(500);
  await p3.locator('text=Join Game').click();
  await p3.waitForTimeout(300);
  await p3.fill('input[placeholder="Your name"]', 'Mike');
  await p3.fill('input[placeholder="Room code"]', roomCode);
  await p3.locator('button:has-text("Join")').click();
  await p3.waitForTimeout(1000);
  console.log('Player 3 in lobby');

  // --- Player 4: Join game ---
  console.log('\n=== Player 4: Joining ===');
  const ctx4 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p4 = await ctx4.newPage();
  await p4.goto(BASE, { waitUntil: 'networkidle' });
  await p4.waitForTimeout(500);
  await p4.locator('text=Join Game').click();
  await p4.waitForTimeout(300);
  await p4.fill('input[placeholder="Your name"]', 'Dave');
  await p4.fill('input[placeholder="Room code"]', roomCode);
  await p4.locator('button:has-text("Join")').click();
  await p4.waitForTimeout(1000);
  console.log('Player 4 in lobby');

  // Screenshot host lobby with all players
  await p1.waitForTimeout(1000);
  await p1.screenshot({ path: 'planning/screenshots/e2e-03-lobby-full.png' });
  console.log('All 4 players in lobby');

  // --- Assign teams ---
  // P1 (host) and P2 join Team 1, P3 and P4 join Team 2
  console.log('\n=== Assigning teams ===');

  // Each player clicks their team's Join button
  // The lobby shows Team 1 and Team 2 columns with Join buttons
  const p1Team1Join = p1.locator('button:has-text("Join")').first();
  if (await p1Team1Join.isVisible({ timeout: 2000 })) {
    await p1Team1Join.click();
    await p1.waitForTimeout(500);
  }

  const p2Team1Join = p2.locator('button:has-text("Join")').first();
  if (await p2Team1Join.isVisible({ timeout: 2000 })) {
    await p2Team1Join.click();
    await p2.waitForTimeout(500);
  }

  const p3Team2Join = p3.locator('button:has-text("Join")').last();
  if (await p3Team2Join.isVisible({ timeout: 2000 })) {
    await p3Team2Join.click();
    await p3.waitForTimeout(500);
  }

  const p4Team2Join = p4.locator('button:has-text("Join")').last();
  if (await p4Team2Join.isVisible({ timeout: 2000 })) {
    await p4Team2Join.click();
    await p4.waitForTimeout(500);
  }

  await p1.waitForTimeout(1000);
  await p1.screenshot({ path: 'planning/screenshots/e2e-04-teams-assigned.png' });
  console.log('Teams assigned');

  // --- Host starts game ---
  console.log('\n=== Starting game ===');
  const startBtn = p1.locator('text=Start Game');
  if (await startBtn.isVisible({ timeout: 2000 })) {
    await startBtn.click();
    await p1.waitForTimeout(2000);
  }

  // Screenshot all players after game starts
  await p1.screenshot({ path: 'planning/screenshots/e2e-05-game-started-p1.png' });
  await p2.screenshot({ path: 'planning/screenshots/e2e-05-game-started-p2.png' });
  await p3.screenshot({ path: 'planning/screenshots/e2e-05-game-started-p3.png' });
  await p4.screenshot({ path: 'planning/screenshots/e2e-05-game-started-p4.png' });
  console.log('Game started - screenshots taken for all 4 players');

  console.log('\n=== E2E test complete ===');
  console.log('Check planning/screenshots/e2e-*.png for results');

  await browser.close();
}

main().catch(err => {
  console.error('E2E test failed:', err.message);
  process.exit(1);
});

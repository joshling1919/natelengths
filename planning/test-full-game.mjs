import { chromium } from 'playwright';

const BASE = 'http://localhost:5173';
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const API = 'http://127.0.0.1:54321/rest/v1';

let failures = [];
let passes = [];

function assert(condition, msg) {
  if (!condition) {
    failures.push(`FAIL: ${msg}`);
    console.error(`  ❌ ${msg}`);
  } else {
    passes.push(msg);
    console.log(`  ✅ ${msg}`);
  }
}

async function waitForText(page, text, timeout = 5000) {
  try {
    await page.locator(`text=${text}`).first().waitFor({ timeout });
    return true;
  } catch {
    return false;
  }
}

async function screenshotAll(players, prefix) {
  for (let i = 0; i < players.length; i++) {
    await players[i].screenshot({ path: `planning/screenshots/full-${prefix}-p${i + 1}.png` });
  }
}

async function getDbState() {
  const headers = {
    'apikey': ANON_KEY,
    'Authorization': `Bearer ${ANON_KEY}`,
  };
  const [gamesRes, roundsRes, playersRes] = await Promise.all([
    fetch(`${API}/games?select=*&order=created_at.desc&limit=1`, { headers }),
    fetch(`${API}/rounds?select=*&order=round_number.desc&limit=1`, { headers }),
    fetch(`${API}/players?select=*&order=joined_at`, { headers }),
  ]);
  const games = await gamesRes.json();
  const rounds = await roundsRes.json();
  const players = await playersRes.json();
  return { game: games[0], round: rounds[0], players };
}

async function main() {
  console.log('🎮 NATELENGTHS FULL E2E TEST');
  console.log('============================\n');

  const browser = await chromium.launch({ headless: true });
  const opts = { viewport: { width: 390, height: 844 } };

  // ==============================
  // PHASE 1: CREATE & JOIN
  // ==============================
  console.log('📋 PHASE 1: Create game & join with 4 players');

  const ctx1 = await browser.newContext(opts);
  const p1 = await ctx1.newPage();
  await p1.goto(BASE, { waitUntil: 'networkidle' });
  await p1.waitForTimeout(500);

  // Player 1 creates game
  await p1.locator('text=Create Game').click();
  await p1.waitForTimeout(300);
  await p1.fill('input[placeholder="Your name"]', 'Josh');
  await p1.locator('button:has-text("Create")').click();
  await p1.waitForTimeout(1500);

  const url1 = p1.url();
  const roomCode = url1.split('/game/')[1];
  assert(!!roomCode, `Game created with room code: ${roomCode}`);

  // Players 2-4 join
  const ctxs = [];
  const pages = [];
  pages.push(p1);

  for (const name of ['Nathan', 'Mike', 'Dave']) {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    ctxs.push(ctx);
    pages.push(page);

    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    await page.locator('text=Join Game').click();
    await page.waitForTimeout(300);
    await page.fill('input[placeholder="Your name"]', name);
    await page.fill('input[placeholder="Room code"]', roomCode);
    await page.locator('button:has-text("Join")').click();
    await page.waitForTimeout(1000);

    const joinedLobby = await waitForText(page, 'Room Code');
    assert(joinedLobby, `${name} joined lobby`);
  }

  // Verify all 4 in DB
  let db = await getDbState();
  assert(db.players.length === 4, `4 players in DB (got ${db.players.length})`);

  // ==============================
  // PHASE 2: ASSIGN TEAMS
  // ==============================
  console.log('\n📋 PHASE 2: Assign teams');

  // P1 (Josh) + P2 (Nathan) -> Team 1
  // P3 (Mike) + P4 (Dave) -> Team 2
  for (let i = 0; i < 4; i++) {
    const page = pages[i];
    const teamIdx = i < 2 ? 0 : 1; // first Join = Team 1, last Join = Team 2
    const joinBtns = page.locator('button:has-text("Join")');
    const count = await joinBtns.count();
    if (count > 0) {
      // Pick the correct team's join button
      if (teamIdx === 0) {
        await joinBtns.first().click();
      } else {
        await joinBtns.last().click();
      }
      await page.waitForTimeout(500);
    }
  }

  await p1.waitForTimeout(1000);
  db = await getDbState();
  const t1 = db.players.filter(p => p.team === 1);
  const t2 = db.players.filter(p => p.team === 2);
  assert(t1.length >= 1 && t2.length >= 1, `Teams assigned: Team1=${t1.length}, Team2=${t2.length}`);

  await screenshotAll(pages, '01-teams');

  // ==============================
  // PHASE 3: START GAME
  // ==============================
  console.log('\n📋 PHASE 3: Start game');

  const startBtn = p1.locator('text=Start Game');
  const startVisible = await startBtn.isVisible({ timeout: 2000 }).catch(() => false);
  assert(startVisible, 'Start Game button visible for host');

  if (startVisible) {
    await startBtn.click();
    await p1.waitForTimeout(3000); // Wait for round init
  }

  // Verify game state
  db = await getDbState();
  assert(db.game.status === 'in_progress', `Game status is in_progress (got ${db.game.status})`);
  assert(db.game.current_round === 1, `Current round is 1 (got ${db.game.current_round})`);
  assert(db.round.spectrum_left !== '', `Spectrum initialized: "${db.round.spectrum_left}"`);
  assert(db.round.phase === 'clue', `Phase is clue (got ${db.round.phase})`);

  await screenshotAll(pages, '02-game-start');

  // Figure out who the clue giver is
  const clueGiverId = db.round.clue_giver_id;
  const clueGiverPlayer = db.players.find(p => p.id === clueGiverId);
  console.log(`  Clue giver: ${clueGiverPlayer.display_name} (Team ${db.round.active_team})`);

  // Find which page is the clue giver
  const clueGiverIdx = db.players.findIndex(p => p.id === clueGiverId);
  const clueGiverPage = pages[clueGiverIdx];

  // ==============================
  // PHASE 4: SUBMIT CLUE
  // ==============================
  console.log('\n📋 PHASE 4: Clue giver submits clue');

  // Clue giver should see "YOU'RE THE CLUE GIVER"
  const seesClueView = await waitForText(clueGiverPage, "YOU'RE THE CLUE GIVER", 5000) ||
                        await waitForText(clueGiverPage, "clue giver", 5000);
  assert(seesClueView, 'Clue giver sees clue giver view');

  // Other players should see waiting
  for (let i = 0; i < pages.length; i++) {
    if (i === clueGiverIdx) continue;
    const seesWaiting = await waitForText(pages[i], 'thinking of a clue', 3000);
    assert(seesWaiting, `Player ${i + 1} sees waiting for clue`);
  }

  // Submit clue
  const clueInput = clueGiverPage.locator('input[placeholder="Type your clue..."]');
  const clueInputVisible = await clueInput.isVisible({ timeout: 3000 }).catch(() => false);
  assert(clueInputVisible, 'Clue input visible');

  if (clueInputVisible) {
    await clueInput.fill('KARAOKE');
    await clueGiverPage.locator('text=Submit Clue').click();
    await clueGiverPage.waitForTimeout(2000);
  }

  db = await getDbState();
  assert(db.round.clue === 'KARAOKE', `Clue submitted: "${db.round.clue}"`);
  assert(db.round.phase === 'guess', `Phase transitioned to guess (got ${db.round.phase})`);

  await screenshotAll(pages, '03-clue-submitted');

  // ==============================
  // PHASE 5: GUESS PHASE
  // ==============================
  console.log('\n📋 PHASE 5: Active team guesses');

  // Active team members (excluding clue giver) should see the dial
  const activeTeam = db.round.active_team;
  const activeTeamPlayers = db.players.filter(p => p.team === activeTeam && p.id !== clueGiverId);
  const opposingTeamPlayers = db.players.filter(p => p.team !== activeTeam);

  for (const atp of activeTeamPlayers) {
    const idx = db.players.findIndex(p => p.id === atp.id);
    const seesClue = await waitForText(pages[idx], 'KARAOKE', 3000);
    assert(seesClue, `${atp.display_name} (active team) sees clue "KARAOKE"`);

    const seesReady = await waitForText(pages[idx], "I'M READY", 3000) ||
                      await waitForText(pages[idx], "I'm Ready", 3000);
    assert(seesReady, `${atp.display_name} sees I'M READY button`);
  }

  // Opposing team should see "Watching the other team guess"
  for (const otp of opposingTeamPlayers) {
    const idx = db.players.findIndex(p => p.id === otp.id);
    const seesWatching = await waitForText(pages[idx], 'Watching', 3000) ||
                         await waitForText(pages[idx], 'KARAOKE', 3000);
    assert(seesWatching, `${otp.display_name} (opposing) sees guess phase`);
  }

  // Active team member clicks I'M READY
  for (const atp of activeTeamPlayers) {
    const idx = db.players.findIndex(p => p.id === atp.id);
    const readyBtn = pages[idx].locator("button:has-text(\"I'm Ready\"), button:has-text(\"I'M READY\")").first();
    const readyVisible = await readyBtn.isVisible({ timeout: 2000 }).catch(() => false);
    if (readyVisible) {
      await readyBtn.click();
      await pages[idx].waitForTimeout(500);
      console.log(`  ${atp.display_name} clicked I'M READY`);
    }
  }

  // Wait for phase transition to opposing_guess
  await pages[0].waitForTimeout(3000);
  db = await getDbState();
  assert(db.round.phase === 'opposing_guess', `Phase transitioned to opposing_guess (got ${db.round.phase})`);
  assert(db.round.guess_angle !== null, `Guess angle locked: ${db.round.guess_angle}`);

  await screenshotAll(pages, '04-guess-locked');

  // ==============================
  // PHASE 6: OPPOSING GUESS
  // ==============================
  console.log('\n📋 PHASE 6: Opposing team guesses left/right');

  // Opposing team should see LEFT/RIGHT buttons
  let opposingGuessed = false;
  for (const otp of opposingTeamPlayers) {
    const idx = db.players.findIndex(p => p.id === otp.id);
    const leftBtn = pages[idx].locator('button:has-text("Left")').first();
    const leftVisible = await leftBtn.isVisible({ timeout: 3000 }).catch(() => false);

    if (leftVisible && !opposingGuessed) {
      assert(true, `${otp.display_name} sees LEFT/RIGHT buttons`);
      await leftBtn.click();
      opposingGuessed = true;
      console.log(`  ${otp.display_name} guessed LEFT`);
      await pages[idx].waitForTimeout(2000);
    }
  }

  assert(opposingGuessed, 'Opposing team submitted guess');

  db = await getDbState();
  assert(db.round.phase === 'reveal', `Phase transitioned to reveal (got ${db.round.phase})`);
  assert(db.round.active_team_score !== null, `Score calculated: ${db.round.active_team_score} points`);
  console.log(`  Active team score: ${db.round.active_team_score}, Opposing bonus: ${db.round.opposing_team_bonus}`);

  await screenshotAll(pages, '05-reveal');

  // ==============================
  // PHASE 7: VERIFY SCORES
  // ==============================
  console.log('\n📋 PHASE 7: Verify scores');

  db = await getDbState();
  assert(db.game.team_1_score >= 0, `Team 1 score: ${db.game.team_1_score}`);
  assert(db.game.team_2_score >= 0, `Team 2 score: ${db.game.team_2_score}`);

  const totalScore = db.game.team_1_score + db.game.team_2_score;
  const expectedTotal = db.round.active_team_score + db.round.opposing_team_bonus;
  assert(totalScore === expectedTotal, `Total score matches: ${totalScore} = ${expectedTotal}`);

  // ==============================
  // PHASE 8: ADVANCE TO ROUND 2
  // ==============================
  console.log('\n📋 PHASE 8: Advance to round 2');

  // Host clicks "Next Round"
  const nextRoundBtn = p1.locator('text=Next Round');
  const nextVisible = await nextRoundBtn.isVisible({ timeout: 3000 }).catch(() => false);
  assert(nextVisible, 'Host sees Next Round button');

  if (nextVisible) {
    await nextRoundBtn.click();
    await p1.waitForTimeout(3000);
  }

  db = await getDbState();
  assert(db.game.current_round === 2, `Advanced to round 2 (got ${db.game.current_round})`);
  assert(db.game.active_team !== activeTeam, `Active team switched from ${activeTeam} to ${db.game.active_team}`);
  assert(db.round.round_number === 2, `Round 2 created`);
  assert(db.round.phase === 'clue', `Round 2 in clue phase (got ${db.round.phase})`);

  // Verify round 2 has a spectrum
  // Give it a moment to init
  await p1.waitForTimeout(2000);
  db = await getDbState();
  assert(db.round.spectrum_left !== '', `Round 2 spectrum initialized: "${db.round.spectrum_left}"`);

  const newClueGiver = db.players.find(p => p.id === db.round.clue_giver_id);
  console.log(`  Round 2 clue giver: ${newClueGiver.display_name} (Team ${db.round.active_team})`);
  assert(newClueGiver.team === db.round.active_team, 'Clue giver is on active team');

  await screenshotAll(pages, '06-round2');

  // ==============================
  // SUMMARY
  // ==============================
  console.log('\n============================');
  console.log('📊 RESULTS');
  console.log('============================');
  console.log(`✅ Passed: ${passes.length}`);
  console.log(`❌ Failed: ${failures.length}`);

  if (failures.length > 0) {
    console.log('\nFailures:');
    failures.forEach(f => console.log(`  ${f}`));
  }

  console.log('\nScreenshots saved to planning/screenshots/full-*.png');

  await browser.close();
  process.exit(failures.length > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('E2E test crashed:', err);
  process.exit(1);
});

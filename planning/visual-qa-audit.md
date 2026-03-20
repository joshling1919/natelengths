# Visual QA Audit: Natelengths vs Wavelength Reference

Each section below compares one of our screens against the Wavelength mobile app reference screenshots. Issues are prioritized P0 (must fix, fundamentally wrong) through P2 (polish).

Reference screenshots: `planning/Snip20260319_18.png` through `_22.png`
Our screenshots were captured at 390x844 (iPhone 14 Pro viewport) via `/dev` walkthrough.

---

## Screen 1: Home

**Reference (Snip 18):** Colorful concentric head silhouettes in warm retro palette (reds, oranges, teals). Starry/speckled texture overlay across entire background. "WAVELENGTH" in large display font overlaid on the art. Three dark rounded pill buttons (PLAY, MY PACKS, HOW TO PLAY) at bottom.

**Ours:** Plain brain emoji, "NATELENGTHS" in system font, subtitle, two dark pill buttons. Flat dark background.

### Issues

- **P0: Missing hero artwork.** The Wavelength home screen is dominated by the colorful concentric head silhouettes. Ours has a single brain emoji. We need a stylized hero graphic. Since we can't copy their art, create a CSS/SVG-based concentric circle pattern using our warm color palette (reds, oranges, yellows, teals) that evokes the same vibe. Consider a radial gradient or layered concentric semicircles.
- **P1: Missing starry texture.** The reference has a speckled/starry particle overlay across the entire background. Add a subtle CSS star-field effect or a repeating dot pattern overlay with low opacity.
- **P1: Title typography.** Reference uses a large, likely custom serif/display font for "WAVELENGTH". Ours uses system-ui bold. Switch to a display font (e.g., import a Google Font like "Righteous", "Bebas Neue", or "Bungee") for the title only.
- **P2: Button styling.** Our buttons are close but lack the slight border/outline glow the reference has. The reference buttons have a subtle lighter border. Add `border: 1px solid rgba(255,255,255,0.1)` or similar.

---

## Screen 2: Lobby

**Reference:** No direct Wavelength reference for lobby (the mobile app lobby is different from our two-team version). This screen is our own design.

### Issues

- **P1: Too much empty space.** The team cards are small and bunched at the top, with a huge empty area below. The team cards should be taller (min-height ~250px) and the layout should better fill the screen.
- **P1: Room code could be more prominent.** The room code display is good but could use a background card/surface behind it to make it pop more, similar to how Jackbox shows room codes.
- **P2: Player cards need more visual weight.** Each player row could have a background pill/chip instead of just text. The emoji could be larger (text-2xl or text-3xl).

---

## Screen 3: Clue Giver

**Reference (Snip 19, clue giver's perspective):** The clue giver sees the dial with the target wedge revealed. The dial dominates the screen. The arc is thick with a warm gradient. The interior shows the scoring zones clearly.

**Ours:** Dial with target revealed, clue input, submit button. Functionally correct.

### Issues

- **P0: Dial arc endpoints are broken.** There are visible orange/red blob shapes at the left and right endpoints of the dial baseline. These are the `strokeLinecap: round` caps of the DialArc `<path>` elements rendering as circles where the arc meets the baseline. Fix: set `strokeLinecap="butt"` on the arc paths, or clip the arc so it doesn't extend past the semicircle endpoints.
- **P0: Dial interior is too flat.** In the reference, the revealed dial shows rich concentric scoring zones that fill the semicircle with warm colors. Ours shows the wedge zones but the rest of the semicircle interior is the dark background color, making it look empty. The entire semicircle interior should have the faint scoring zone colors visible (the ScoringZones component at 15% opacity isn't enough). Increase opacity to ~30-40% or make the background fill of the semicircle slightly lighter.
- **P1: Dial arc needs to be thicker.** The reference arc border is a chunky, bold ring. Ours is thinner. Increase `strokeWidth` from 22 to ~30-35.
- **P1: Needle handle is too small.** In the reference, the red circle handle is prominent and bold. Increase `HANDLE_RADIUS` from 16 to ~22.
- **P2: "YOU'RE THE CLUE GIVER" should be more visually distinct.** Maybe a different color or slightly larger font.

---

## Screen 4: Waiting for Clue

**Reference:** No direct equivalent screenshot. The mobile app shows a simple waiting state.

**Ours:** Thinking emoji, "Josh is thinking of a clue...", bouncing dots.

### Issues

- **P2: Fine as-is.** This is a transitional screen. The thinking emoji + bouncing dots is appropriate. Could optionally add a subtle pulsing glow behind the emoji.

---

## Screen 5: Guess Phase

**Reference (Snip 19):** "KRISTEN'S CLUE / DARTH VADER" at top. Large semicircle dial with dark cover hiding the target. Thick warm-gradient arc. Red handle on the arc. Small player avatar circles shown near the dial. Bottom: emoji reactions row, "5/9" ready count, "I'M READY" teal button.

**Ours:** "JOSH'S CLUE / KARAOKE" at top. Dial with dark cover. Handle at center. "Drag the needle, then lock in" text. 1/2 count + "I'M READY" button. Emoji bar at very bottom.

### Issues

- **P0: Same dial arc endpoint blobs** as Screen 3. The strokeLinecap round caps are showing as colored blobs at the baseline.
- **P0: Dial is too small.** The reference dial dominates roughly 50-60% of the screen height. Ours is significantly smaller, pushed toward the middle with too much empty space above and below. The dial should be larger, filling more of the available space. Consider removing padding-top or making the dial container `flex-1` so it expands.
- **P1: Missing player avatar indicators on the dial.** The reference shows small player emoji circles near the arc, indicating where each teammate has their guess. We don't show this. Add small avatar dots on or near the arc for each team member's last-known position.
- **P1: "I'M READY" button layout.** The reference has the ready button spanning more of the width with the count integrated. Our layout with "1/2" to the left of the button is fine but the button could be wider/more prominent.
- **P1: Clue text size.** "KARAOKE" should be even larger and bolder. The reference has the clue word as the most prominent text on screen. Bump to `text-4xl` or `text-5xl`.
- **P2: Dark cover color.** The reference dark cover appears to be a slightly different shade than the background (very subtle, so you can see the semicircle shape). Our DarkOverlay fill is `#1a1a2e` which is the same as the background. Change to `#222244` or similar so the semicircle shape is subtly visible even when covered.

---

## Screen 6: Opposing Guess

**Reference:** No direct screenshot for this phase (board game mechanic, not in mobile app).

**Ours:** Locked dial, "Is the target to the LEFT or RIGHT?", two buttons.

### Issues

- **P0: Same dial arc endpoint blobs.**
- **P1: LEFT/RIGHT buttons need more visual weight.** They're functional but could be more engaging. Consider adding arrow icons that are larger, or using color-coded buttons (e.g., left button has a subtle left-pointing gradient).
- **P2: Could show which team is guessing.** Add "Team 2's turn to guess" label.

---

## Screen 7: Reveal

**Reference (Snip 20):** Dial with target wedge revealed. The wedge has concentric scoring zones in warm colors (gold center, orange, red outer). The handle stays in place. Emoji icons float around the screen. "Waiting for the next round to start..." text at bottom.

**Ours:** Dial with target revealed. "Close! +3 points" in orange. Team scores. Toggle button. Emoji bar at bottom.

### Issues

- **P0: Same dial arc endpoint blobs.**
- **P0: The needle handle is not visible on the reveal.** The handle should clearly show WHERE the team guessed vs where the target was. Both the handle position and the target center should be distinguishable. Currently the handle blends into the wedge when close. Consider adding a white outline or making the handle render on top with a contrasting stroke.
- **P1: Score text could animate in.** The reference implies a moment of reveal. Our score text appears instantly. Add the `scorePopIn` CSS animation from `animations.css` to the score display elements. Something like `animation: scorePopIn 0.5s ease-out 0.8s both` (delayed to appear after the wedge reveals).
- **P1: Missing the "where you guessed" indicator.** The reference shows the relationship between guess and target clearly. Consider adding a small arrow or line showing the distance.
- **P2: "TOGGLE: SHOW TARGET" button text is dev-mode only.** In the real game this would be "Next Round". Just a note for the walkthrough.

---

## Screen 8: Final Score

**Reference (Snip 21, 22):** "FINAL SCORE / 12 points" header. A semicircular score GAUGE with colored zones (NOPE in red/pink, OK in orange, GOOD in green, GREAT in teal/blue). Zone labels printed on the gauge. A large red indicator dot on the gauge showing where the score lands. Floating emoji reactions everywhere. "PLAY AGAIN" teal button + "BACK TO LOBBY" outline button.

**Ours:** "FINAL SCORE / Team 1 wins!" Simple number display (7 vs 5). Trophy emoji. Single "BACK TO LOBBY" button. Emoji bar.

### Issues

- **P0: Missing the semicircular score gauge.** This is the signature visual of the final score screen in Wavelength. Our screen is a plain text layout. Build a `ScoreGauge` component: a semicircle divided into 4 colored zones (NOPE/OK/GOOD/GREAT) with labels, and an animated red indicator dot that sweeps from left to its final position. The gauge should be as prominent as the game dial.
- **P0: Missing "PLAY AGAIN" button.** The reference has two buttons: teal "PLAY AGAIN" + outline "BACK TO LOBBY". We only have "BACK TO LOBBY".
- **P1: Score display is too plain.** Instead of just showing "7" and "5", the numbers should be larger with the winning team's score having a glow/highlight effect. Add a subtle animation on mount.
- **P1: Missing team name labels in a more prominent way.** Could show player emojis under each team's score.
- **P2: Trophy emoji is fine but could be animated.** A slight bounce or scale-in animation on mount.

---

## Global Issues (All Screens)

- **P0: Dial arc endpoints.** The `strokeLinecap="round"` on DialArc creates visible colored blobs at the left and right ends of the baseline on every screen that shows the dial (Screens 3, 5, 6, 7). This is the single most noticeable visual bug. Fix in `src/components/dial/DialArc.tsx`.
- **P1: Font weight.** The reference app uses bolder weights throughout. Our text feels lighter. Consider using `font-bold` more aggressively and increasing the base font size slightly.
- **P1: Background.** The reference has a richer, slightly textured dark background. Ours is flat `#1a1a2e`. Consider adding a very subtle radial gradient (slightly lighter in center) or a noise texture overlay at ~3% opacity.
- **P2: Screen transitions.** Currently screens swap instantly. Adding a subtle fade transition (200-300ms) between phases would feel more polished.

---

## Priority Summary for Agents

### Must Fix (P0) - assign to opus agents:
1. **Fix dial arc endpoint blobs** (`DialArc.tsx` - strokeLinecap)
2. **Build ScoreGauge component** for final score screen (new component)
3. **Make dial bigger** on guess/opposing/reveal screens (layout/sizing)
4. **Enrich dial interior** (increase ScoringZones opacity, adjust DarkOverlay color)
5. **Add PLAY AGAIN button** to final score screen

### Should Fix (P1):
6. Home screen hero graphic (CSS/SVG concentric circles)
7. Title display font
8. Thicker dial arc + larger handle
9. Player avatar indicators on dial during guess
10. Score pop-in animation on reveal
11. Larger clue text
12. Starry background texture

### Polish (P2):
13. Button border styling
14. Lobby empty space
15. Screen transitions
16. Trophy animation

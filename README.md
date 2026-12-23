# Bharathi's Bakery

Run a tiny Christmas bakery for a village of sweet-toothed animals. Each day has three guests. A messy first batch still counts. Finish the day to bank tips, open the next recipe and keep your best score.

## Start locally

Use a recent desktop browser and Node.js 22 or newer. Node is already installed on the development computer. In PowerShell, open this folder and run the preview server.

```powershell
Set-Location -LiteralPath "C:\Users\theen\OneDrive\Documents\programming\Bharathi's_Kitchen"
node server.js
```

Open [the local game](http://127.0.0.1:4173/bakery/). Leave the terminal running while you play. Press Ctrl+C there to stop the server. If a preview is already running, just open the link. Use the server because the browser loads separate JavaScript modules over HTTP.

There is no install or build step for the game. The server uses only Node's built-in libraries and listens on this computer. The browser handles the artwork, controls, sound and saves. All game files load from the same site.

## Play

- **Play** or **Continue** opens the difficulty picker. Relaxed gives unlimited patience and wide targets. Normal gives 120 seconds of patience. Challenging gives 60 seconds and narrower targets. All recipes and upgrades are available at every difficulty.
- Take an order and check the ticket on the left. Hold the flour bag until the marker is in green. Release, then choose **Mix it** or retry. Move the pointer around the bowl without clicking. Either direction works.
- Scoop and drop onto the centers of the dotted rings. Drag from the bowl or click the bowl and then a ring. Use **Undo** to replace the last scoop.
- Start baking and watch the bar. Click the oven door or **Take out** while the marker is in green. The oven turns itself off eventually. You can finish any batch.
- On day two, circle each cupcake to pipe a spiral. On day three, move the rolling pin from side to side before portioning jam tart pastry.
- Pick a topping and click each dessert. Correct mistakes by selecting another topping and clicking again. Serve when ready.
- The receipt gives up to 20 points for flour, 15 for placement, 25 for baking, 30 for decoration and 10 for patience. Cupcake decoration splits the points between frosting and toppings. Patience affects points only after half the allotted time. A guest will always accept the order.
- Select **Close bakery** after the third guest. This banks the day's tips. Spend them on a self-centering scoop or a longer golden window in the oven. Upgrades also appear under **Recipe Book**.
- Pause with Escape or the pause button. Switching tabs pauses active orders. Music starts after a click. Settings allow music and master sound to be switched off separately.

## Progress and privacy

The site uses one browser storage key, `bharathis-bakery:save:v1`. Settings and equipment purchases save immediately. Completed days save on the summary screen. Refreshing mid-shift discards that day's orders and unbanked tips. Use one tab at a time. Saves stay in the current browser profile and site, including the port. A local save will not appear on GitHub Pages.

If storage is blocked or full, the game displays a warning and continues in memory. An unreadable save starts fresh and is replaced on the next successful save. Use **Settings → Reset progress → Reset everything** to clear the game's progress and preferences.

## How the pieces fit

| File | Where to make changes |
| --- | --- |
| `src/data/menu.js` | Guests, dialogue, recipe timing and unlock days |
| `src/game/rules.js` | Orders, difficulty, upgrades, scoring and rewards |
| `src/main.js` | Scene transitions, the pause-aware clock and user actions |
| `src/stations/` | Pointer gestures and animations for each action |
| `src/ui/art.js` and `src/ui/screens.js` | Reusable illustrated pieces and screen layouts |
| `styles/` | Interface, animations and kitchen positioning on a scaled 1280 × 720 stage |
| `src/game/audio.js` | Web Audio bell tune and sound effects |
| `src/storage/save.js` | Save format, validation and browser storage |
| `assets/ART.md` | Artwork prompts, asset sources and font licensing |

To add a recipe, append a record in `recipes` with a unique ID, plural name, next unlock day, mix name, seconds to golden and a short tip. Reuse `roll: true` or `frost: true` for the existing gestures. For a new action, follow the pattern in `roll(ctx)`. Register it in `stations` in main.js, call `next` from the preceding station and add its name to the phase list in screens.js. Use `ctx.tick` for timing so pauses work. Update `treat` to draw its distinct appearance. If adding a topping, add its data and a matching `toppingArt` branch. Review the book and topping layouts when adding more than three recipes or four toppings.

Save validation compares unlocked recipe IDs with the menu. If changing IDs or adding a recipe for a day players already reached, migrate old saves before applying that check. Add a rule test and try both a fresh and a returning player.

## Tests

Run `node --test tests/rules.test.js` for rules and storage. No packages are needed.

For the optional real-browser playthrough, install Chrome. The development workspace already has Playwright Core under the ignored `.tools` folder. In a fresh checkout, install that test helper first.

```powershell
npm.cmd install --prefix .tools playwright-core@1.66.1
node tests/browser.mjs
```

This launches headless Chrome with an isolated browser profile, runs a temporary preview on port 4174 and saves review screenshots in `.tools`. It checks a fresh shift, an imperfect order, pause and resume, equipment, reloads, all difficulties, frosting, pastry rolling, reset and storage failures. It simulates the document-hidden event. The test fails on page errors or failed HTTP responses. It uses mouse events for dragging, click-to-place and movement-only gestures.

## Static hosting

The complete playable site consists of `index.html`, `assets/`, `src/` and `styles/`. Keep them together with the same names and relative paths. For GitHub Pages, put those files at the publishing root and choose that branch and folder in the repository's Pages settings. No base-path setting or compilation is needed. The local `/bakery/` path exercises the same nested layout. Keep development tools, planning notes and private family details out of the published files. The game has not been published.

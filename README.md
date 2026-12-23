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

**Play** or **Continue** opens the difficulty picker. The first **Take order** starts the shift. From then on, each guest's timer starts when they arrive, even while you're reading another receipt. Cupcakes and tarts get four extra seconds for their extra step. All recipes and upgrades are available at every difficulty.

| Mode | Time per cookie order | Guests arrive every | Flour and baking targets |
| --- | --- | --- | --- |
| Relaxed | Unlimited | 10 seconds | Wide |
| Normal | 70 seconds | 8 seconds | Medium |
| Challenging | 57 seconds | 5 seconds | Narrow |

Click tickets at the top or press **1**, **2** and **3** to switch. Work stays where you left it. Serve in any order. The day ends once you've served all three guests. If nobody is waiting, the next guest comes early.

Try starting the second batch while the first tray bakes. Watch the bake countdown on the first ticket and click **Pull** there when it turns green. The tray comes out while you keep working on the second batch. Get that one baking, then switch back to the first to decorate and serve.

### At the stations

- Hold the flour bag and release in the green zone to go straight to the mixer. If you miss, you can **Pour again** or keep the flour you have.
- Click **Start mixing** once. The mixer runs for three seconds, even on another ticket, then moves on to rolling or portioning. The ticket shows how long is left.
- Scoop and drop onto the centers of the dotted rings. Drag from the bowl or click the bowl and then a ring. Use **Undo** to replace the last scoop.
- Each tray bakes independently. Click the oven door or **Take out** in the green zone, or use **Pull** on the ticket from anywhere. An unattended tray keeps browning until the heat shuts off. You can still decorate and serve it.
- On day two, circle each cupcake to pipe a spiral. On day three, move the rolling pin from side to side before portioning jam tart pastry.
- Pick a topping and click each dessert. Correct mistakes by selecting another topping and clicking again. Serve when ready.
- The receipt gives up to 20 points for flour, 15 for placement, 25 for baking, 30 for decoration and 10 for patience. Cupcake decoration splits the points between frosting and toppings. Patience points drop during the last third of the timer. A red countdown warns you at eight seconds. At zero, you also lose 25 points (down to a minimum score of zero) and get no tip. A late order still counts toward completing the day. Click any served ticket to review its receipt. **Back to work** prioritizes hot trays and then the closest deadline you can still meet.
- Select **Close bakery** after the third guest. This banks the day's tips. Spend them on a self-centering scoop or a longer golden window in the oven. Upgrades also appear under **Recipe Book**.
- Pause with Escape or the pause button. Switching tabs pauses active orders. Music starts after a click. Settings allow music and master sound to be switched off separately.

## Progress and privacy

The site uses one browser storage key, `bharathis-bakery:save:v1`. Settings and equipment purchases save immediately. Completed days save on the summary screen. Refreshing mid-shift discards that day's orders and unbanked tips. Use one tab at a time. Saves stay in the current browser profile and site, including the port. A local save will not appear on GitHub Pages.

If storage is blocked or full, the game displays a warning and continues in memory. An unreadable save starts fresh and is replaced on the next successful save. Use **Settings → Wipe all save data → Yes, wipe my save** to permanently delete this bakery's progress and preferences in the current browser.

## How the pieces fit

| File | Where to make changes |
| --- | --- |
| `src/data/menu.js` | Guests, dialogue, recipe timing and unlock days |
| `src/game/rules.js` | Orders, difficulty, upgrades, scoring and rewards |
| `src/game/shift.js` | Guest arrivals, independent oven timers, ticket progress and serving |
| `src/main.js` | Scene transitions, the pause-aware clock and user actions |
| `src/stations/` | Pointer gestures and animations for each action |
| `src/ui/art.js` and `src/ui/screens.js` | Reusable illustrated pieces and screen layouts |
| `styles/` | Interface, animations and kitchen positioning on a scaled 1280 × 720 stage |
| `src/game/audio.js` | Web Audio bell tune and sound effects |
| `src/storage/save.js` | Save format, validation and browser storage |
| `assets/ART.md` | Artwork prompts, asset sources and font licensing |

To add a recipe, append a record in `recipes` with a unique ID, plural name, next unlock day, mix name, seconds to golden and a short tip. Reuse `roll: true` or `frost: true` for the existing gestures. For a new action, follow the pattern in `roll(ctx)`. Register it in `stations` in main.js, call `next` from the preceding station and add a label in `stationNames` in screens.js. Use `ctx.tick` for actions that run only while the player is at that station. Put timers that keep running on other tickets in `advanceTime` in shift.js. Both stop on pause. To tune difficulty, change `patience` (seconds per guest), `interval` (seconds between arrivals) and `window` (accuracy tolerance) in rules.js. Update `treat` to draw its distinct appearance. If adding a topping, add its data and a matching `toppingArt` branch. Review the book and topping layouts when adding more than three recipes or four toppings.

Save validation compares unlocked recipe IDs with the menu. If changing IDs or adding a recipe for a day players already reached, migrate old saves before applying that check. Add a rule test and try both a fresh and a returning player.

## Tests

Run `node --test tests/*.test.js` for rules and storage. No packages are needed.

For the optional real-browser playthrough, install Chrome. The development workspace already has Playwright Core under the ignored `.tools` folder. In a fresh checkout, install that test helper first.

```powershell
npm.cmd install --prefix .tools playwright-core@1.66.1
node tests/browser.mjs
```

This launches headless Chrome with an isolated browser profile, runs a temporary preview on port 4174 and saves review screenshots in `.tools`. It checks a fresh shift, an imperfect order, overlapping tickets, pulling a tray during mixing, late and on-time orders, pause and resume, equipment, reloads, all difficulties, frosting, pastry rolling, reset and storage failures. It simulates the document-hidden event. The test fails on page errors or failed HTTP responses. It uses mouse events for dragging, click-to-place and movement-only gestures.

## Static hosting

The complete playable site consists of `index.html`, `assets/`, `src/` and `styles/`. Keep them together with the same names and relative paths. For GitHub Pages, put those files at the publishing root and choose that branch and folder in the repository's Pages settings. No base-path setting or compilation is needed. The local `/bakery/` path exercises the same nested layout. Keep development tools, planning notes and private family details out of the published files. The game has not been published.

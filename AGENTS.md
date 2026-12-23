# Bharathi's Bakery

This is a handmade Christmas Secret Santa gift for the developer's sister, who loves baking. The gift must cost $0. The developer knows basic web development and wants to keep adding to the game. Explain important choices in plain language.

At the planning handoff, the project contains only this guide. Check the current files before working. Begin implementation when the user asks for it. If asked to build, use the defaults below for undecided details and get a playable game running before asking about personalization.

## Decisions from the planning chat

- Make an original 2D browser game for desktops and laptops. Support a mouse and a laptop trackpad. Mobile layouts and touch gestures can wait.
- Use the station-based cooking and order management of the Papa's games as inspiration. Create original characters, artwork, screens, dialogue and recipes.
- Make baking hands-on. The player should pour, stir, portion, time the bake and decorate through direct actions. The results should visibly reflect what the player did.
- Start with a small bakery. Let the player earn progress, unlock new desserts and ingredients, and eventually improve equipment. Each new dessert should add a meaningful action.
- Let the player select relaxed, normal or challenging difficulty. Make the differences clear before play.
- Use a cozy cartoon style with expressive characters, inviting food and warm colors.
- Save progress automatically in the browser. The game must work on static hosting such as GitHub Pages, without a paid service, account or backend for players.
- Keep the code in clearly named files and folders so recipes and stations are easy to extend.

## First playable version

The priority is a working game. The following is a suggested first release, with room to adjust the details during implementation. Build one complete playable order first, then finish the shift, unlock and save loop.

1. **Open the bakery.** Show a start screen, a difficulty picker and a way to continue an existing save. Use “Bharathi's Bakery” as a working title. Keep it easy to rename.
2. **Take an order.** A customer requests cookies. Keep a ticket visible with the quantity and toppings. Teach each action with a short in-game cue.
3. **Prepare the batch.** Hold to pour toward a target, move the pointer around the bowl to stir, then scoop and place portions on a tray. Show the flour level, batter and dough responding to the player's actions.
4. **Bake and finish.** Let the player remove the tray as the cookies turn golden. Let them draw icing or place toppings, then serve the order. Allow recovery from mistakes so a bad batch never blocks the shift.
5. **Give feedback.** Show the customer's reaction, a score breakdown and earned tips or experience. Make it clear how timing, order accuracy and the player's actions affected the result.
6. **Finish a short day.** Aim for three orders. Show the day's earnings and progress, then let the player start another day. Unlock cupcakes with a frosting gesture after the first completed day so the player can try a second recipe quickly.

For relaxed play, remove patience penalties and let the player learn at their own pace. For normal play, use forgiving timing windows and gradual patience loss. For challenging play, narrow the timing windows and shorten patience. Keep all recipes accessible in every mode. Pause active timers when the game is paused or the tab is hidden.

Warm wood, pastel pink, vanilla cream, mint accents and hand-drawn order tickets are suggested art directions. Prioritize readable controls, appetizing illustrations and visible reactions. Scale the play area to fit a laptop browser window. Avoid requiring a full-screen window or a scroll during a baking action.

## Technical starting point

No stack was finalized. For the first release, prefer plain JavaScript, HTML, CSS and SVG with no paid or remote runtime dependencies. Layer reusable illustrations for dough, baked goods, icing and toppings. Pointer events can handle the baking interactions. Phaser is an option if managing animated scenes and timers becomes complex. TypeScript and Vite were also discussed. React and Three.js are optional and have no current requirement.

Keep static hosting simple. Use relative asset paths and test from a project subdirectory. If using ES modules, document a local HTTP server command. If using a build tool, document installation, development, the production build, the GitHub Pages base path and the output folder. Do not assume that double-clicking an HTML file works unless tested.

### Suggested layout for implementation

```text
index.html            Entry page
styles/               Layout, theme and animations
assets/               Original art, sounds and license notes
src/main.js           Start the game and connect the screens
src/game/             Shift state, orders, difficulty, scoring and unlocks
src/data/             Recipes, ingredients and customer definitions
src/stations/         Separate preparation, oven and decoration interactions
src/ui/               Menus, tickets, feedback and day summaries
src/storage/          Save, load, validation and reset
tests/                Checks for the game rules and persistence
README.md             Run, test, publish and add a recipe
```

Keep recipe data separate from station behavior. Reuse stations across desserts. Keep scoring, unlock rules and save logic independent of rendering where practical. Explain each dependency you add and what it does.

## Saving and privacy

Use a namespaced, versioned localStorage entry for persistent progress. Store completed days, earnings, unlocks, difficulty and any implemented settings or upgrades. Save after completing a day and whenever permanent changes occur. Avoid granting the same reward twice on reload. For the first version, resuming from the last completed day is sufficient. Tell players when progress is saved.

Validate saved data. If storage is unavailable or a save is unreadable, explain the issue and keep the game playable. Confirm before resetting progress. Saves belong to the current browser profile and site. A save made on localhost will not follow the player to GitHub Pages. JSON export and import are possible later additions.

Leave personal content for later. Ideas include a custom baker, family customers, inside jokes, real recipes, a Christmas introduction and a Secret Santa letter. Use fictional content for now. Keep private information out of the public site. Prepare for static hosting and leave publishing to a separate user request.

## Before calling the first version playable

- Run it in a real desktop browser. Play from a fresh start through a complete shift, serve an imperfect order, unlock cupcakes and try the new frosting action.
- Check all three difficulty modes, trackpad-friendly controls, pause and resume, and a laptop-sized viewport such as 1366 × 768.
- Refresh and reopen the game. Check that progress and settings survive, rewards stay correct and reset works. Test missing, invalid and unavailable storage.
- Check for console errors and missing assets under a nested static path. Give the user exact launch instructions, what was tested and any known limitations.

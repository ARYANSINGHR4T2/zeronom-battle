# Zeronom Battle

<p align="center">
  <img src="art/0.webp" width="29%" alt="Pyrelynx, a flame-tailed lynx">
  <img src="art/1.webp" width="29%" alt="Thornhart, a stag in leaf armour">
  <img src="art/2.webp" width="29%" alt="Rilldrake, a blue water dragon">
</p>

Choose a companion, collect six species and earn the three guardian seals in **Moonfall Arena**. Each turn, you can see the rival’s next attack. Do you guard a heavy hit, spend focus to finish the fight, or risk a capture?

[Download the game](https://github.com/ARYANSINGHR4T2/zeronom-battle/archive/refs/heads/main.zip) · [Combat engine](engine.js) · [Test suite](tests) · [Gold ledger](#gold-and-the-economy-monitor)

## Play locally

Extract the downloaded folder and open `index.html` in a modern browser. Keep the artwork, scripts and CSS together. Everything runs locally without a wallet, account or build step.

For consistent browser saves, serve the folder at the same address each time. From the project root, run

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [localhost on port 8080](http://127.0.0.1:8080/). The team, battle log and current turn save in that browser on that origin. Clearing site data or confirming **New game** clears the save.

## Gold and the economy monitor

Select the gold balance beside the battle log. A victory earns 45 gold, a capture earns 30 and a guardian victory earns 120. Between fights, spend 30 on a focus tonic to start the next encounter with one focus. Losses and retreats have no payout. Older saves keep their team and begin recording new rewards from zero.

**Export CSV** downloads the ledger with UTC timestamps and the anonymous ID `Arena-01`. Open the [Game Economy Monitor](https://github.com/ARYANSINGHR4T2/ai-driven-game-economy-optimizer-bot) and import it. In the portfolio edition, **Analyze gold** reads the save directly in the same browser. The ledger has rewards and purchases only. This single-player mode has no player market or bot labels. Starting a new game clears the ledger together with progress.

## Your first fight

Pick Pyrelynx, use Strike on the first turn and Guard on the second. Solar fang will leave the wild Thornhart weak enough to capture. Check the odds before you commit. One more Strike improves your odds, but a knockout ends the encounter.

| Key | Move | Effect |
| --- | --- | --- |
| 1 | Strike | Deal damage and gain one focus. |
| 2 | Guard | Block 82% of the hit and gain two focus. Wait a turn before guarding again. |
| 3 | Signature | Spend two focus on your companion’s unique ability. |
| 4 | Capture | Recruit an unowned wild species at 40% HP or less. |

Use the buttons on mobile or desktop. Select a portrait to inspect a teammate or switch fighters. Switching is free before your first move. Later, your incoming fighter takes the rival’s hit. A knockout brings in the next healthy teammate. Everyone recovers before the next encounter.

## Field guide

| Companion | Evolution | Element | Signature |
| --- | --- | --- | --- |
| Pyrelynx | Solraze | Ember | Solar fang ignores armour. |
| Thornhart | Verdantor | Grove | Wild bloom restores health. |
| Rilldrake | Abyssion | Tide | Tidal veil shields against the counterattack. |
| Flarewing | Aurestrix | Ember | Skyfire hits harder when the rival is at half health or less. |
| Cragpaw | Monolith | Grove | Fault line breaks four points of armour for the fight. |
| Frostveil | Glacifang | Tide | Frost bite refunds one focus. |

<p align="center">
  <img src="art/3e.webp" width="29%" alt="Aurestrix">
  <img src="art/4e.webp" width="29%" alt="Monolith">
  <img src="art/5e.webp" width="29%" alt="Glacifang">
</p>

- Ember beats Grove, Grove beats Tide, and Tide beats Ember. Advantage multiplies attack by 1.25 and disadvantage by 0.8 before armour.
- Captures are guaranteed at 15% HP or below. A miss costs a counterattack and guarantees the next attempt in that fight. Evolved rivals keep their form. Guardians cannot be captured.
- The finishing fighter earns 50 XP for a capture, 100 XP for a win or 150 XP for a guardian victory. Each 100 XP adds a level up to level 15. Evolve between battles from level 3.
- Three wins unlock guardian challenges. Defeat the level 3, 5 and 7 guardians to become arena champion.

## Code and tests

`engine.js` contains the combat rules, encounter generation, progression and save validation. `game.js` renders the interface and handles input, sound effects and local saves. `game.css` includes the responsive layouts and reduced-motion support. The artwork lives in `art/`.

Run the rules suite with Node.js 20 or later. It includes 30 simulated campaigns across the three starters, wallet accounting and CSV export.

```sh
node --test tests/*.cjs
```

## Original Web3 prototype

I started Zeronom as a Solidity experiment in Remix. The [original Web3 interface](legacy/zeronom_battle_ui.html) is preserved for reference. It loads an external library and requests wallet access on startup. The Solidity source and a verified deployment are absent from this repository. Use `index.html` for the playable game. Its saves stay in your browser and it makes no blockchain transactions.

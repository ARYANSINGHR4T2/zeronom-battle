# Zeronom Battle

A little side project - a single-page front end for a Solidity game I was building where you create/catch monster-ish creatures ("Zeronoms"), battle them against each other, and evolve them. Think a very stripped-down Pokemon-on-chain idea.

This repo is just the UI (`zeronom_battle_ui.html`) - plain HTML/CSS/JS, no build step, no framework. It talks to a smart contract through web3.js using MetaMask as the wallet.

## What it does

- Create a starter Zeronom with a name
- Catch a wild one
- Battle two of your Zeronoms against each other by ID
- Evolve a Zeronom once it's leveled up enough
- List out all the Zeronoms you own, with their element, level, wins/losses and battle cooldown

## Running it

There's no build process, it's a static file:

1. Open `zeronom_battle_ui.html` in a browser (or serve it with something like `npx serve` if you want)
2. Have MetaMask installed and connected to whatever network the contract is deployed on
3. Approve the connection when it prompts you

The contract address is hardcoded near the top of the `<script>` tag - swap it out if you deploy your own version.

## Notes / things I know are missing

- The Solidity contract itself isn't in this repo yet, just the front end that talks to it. Planning to add the contract source separately.
- Zero styling polish beyond the basics - this was mostly about getting the contract calls working end to end.
- No error handling beyond a plain `alert()` if a transaction fails. Works fine for testing, not great UX.
- Started this to get more comfortable with web3.js and calling contract methods from a UI instead of just Remix/Hardhat scripts.

Was fun to put together, might come back and actually finish the contract and add real art for the Zeronoms at some point!


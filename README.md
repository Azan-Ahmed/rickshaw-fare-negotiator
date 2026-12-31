# Rickshaw Fare Negotiator 🛺

[![CI](https://github.com/Azan-Ahmed/rickshaw-fare-negotiator/actions/workflows/ci.yml/badge.svg)](https://github.com/Azan-Ahmed/rickshaw-fare-negotiator/actions/workflows/ci.yml)

![Rickshaw Fare Negotiator mid-bargain on the Dhanmondi 27 to Science Lab route](docs/screenshot.png)

A small bargaining game set in Dhaka. Pick a route, check the conditions — time of day, traffic, weather, and mama's mood — then negotiate a fair rickshaw fare before his patience runs out.

**Live demo:** https://azan-ahmed.github.io/rickshaw-fare-negotiator/

## How to play

1. **Pick a route** — real Dhaka hops like TSC → Shahbagh, Farmgate → Karwan Bazar, Mirpur 10 → Mirpur 1, Dhanmondi 27 → Science Lab, Motijheel → Gulistan, Uttara → Airport area, Banani → Gulshan 2, and New Market → Dhaka University. Distances shown are approximate.
2. **Check the conditions.** Rain, gridlock, late nights, and a grumpy mama all push the fair fare up; midday and a cheerful mama pull it down. Hit *Randomise conditions* for a new draw.
3. **Bargain.** Mama opens high (roughly 1.6–2.2× the fair fare). Offer with the slider, type an amount, or use the quick-offer buttons. He counters each round, and his real minimum quietly drops as rounds pass.
4. **Don't insult him.** Offers far below fair drain his patience fast. Three insulting lowballs and he pedals away — you walk.
5. **Get graded.** When a deal closes, the hidden fair fare is revealed and you get an S/A/B/C grade based on what you paid versus fair, plus your savings versus his opening ask. Each level brings a tougher mama with a higher floor and less patience. Your best result is kept in `localStorage`.

## Features

- 8 Dhaka routes with approximate distances
- Randomised conditions: time of day, traffic, weather (rain raises the fare), mama's mood
- Hidden fair fare computed from distance + conditions, revealed after the deal
- Mama counter-offers, a patience meter, and Banglish dialogue
- Walk-away after repeated insulting offers
- S/A/B/C grading, round count, cumulative savings, level progression with harder mamas
- Best score saved in `localStorage`
- Fully offline, no dependencies, mobile responsive

## Run it

Just open `index.html` in a browser — no build step, no server needed.

Or serve the folder with any static host (e.g. GitHub Pages):

```bash
# optional local server
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Tech

Plain HTML, CSS, and vanilla JavaScript. No frameworks, no CDNs, no external assets — everything works offline and on GitHub Pages. The game logic in `app.js` is pure and exported for Node, so it can be unit-tested headlessly.

## Author

Tafsirul Ahmed Azan

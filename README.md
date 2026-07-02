# VESPERTINE
### *The Lamplighter of Hollow Sound*

![Vespertine — the Lamplighter rows out beneath the beacon](assets/hero.png)

> *The tide takes the lights of Hollow Sound.*
> *You are the one who rows out to argue.*

---

## The Story

When the sea rose and took the town, it did not take everything. Something stayed behind in the water — small lights the old keepers call **wisps**: what ghosts leave behind when they forget themselves. Every night they rise from the drowned streets, and every night the **Undertow** — a hunger with no face, only a faint rose-red rim where the dark bends around it — comes to swallow them back down.

You are the Lamplighter. Your job is older than the town and will outlast its drowning: row out into Hollow Sound, gather the wisps into your lantern, and carry enough light home to set the coast's beacons burning before dawn.

Five nights. Five beacons. One small boat against the whole patient dark.

## Play

Open `index.html` in any modern browser. No build step, no dependencies, no server required — it's vanilla JS on a single canvas. (For the wallpapers to load you may want a local server: `python3 -m http.server` and visit `localhost:8000`.)

Or play it wherever this repo is hosted with GitHub Pages.

## Controls

| Input | Action |
| --- | --- |
| **Pointer / touch** | Row the boat — the keeper follows your hand |
| **Click / Space** | **FLARE** — a burst of lamp-oil light that drives the Undertow back and pulls distant wisps toward your lantern |
| **Escape** | Abandon the night and row back to shore |

- **Gather wisps** by drifting close — your lantern draws them in.
- **Meet the night's quota before dawn** (the bar at the top burns down). Meet it early and hold on, and the beacon takes the light ahead of sunrise.
- **Chain collections** for combos — chains charge your flare faster.
- **The Undertow** eats wisps and staves in hulls. Three hits and you swim home.
- Later nights bring schooling wisps, faster hunters, a moonless dark that eats your sight, and — at the Mouth of the Sound — all of it at once.

## The Five Nights

1. **The Shallow Drift** — learn the water. One slow hunger.
2. **The Glass Meadows** — the drowned town's lamps still burn below. Wisps school; chain them.
3. **The Bell Graveyard** — the Undertow hunts by sound now. The flare is no longer optional.
4. **The Long Dark** — no moon. Your lantern's circle is the whole world.
5. **The Mouth of the Sound** — the last light, the whole hunger, the end of the argument.

## Tonight's Tide (daily mode)

Once a night, the sea deals the **same seeded hand to every keeper on the coast** — same currents, same hungers. Ninety seconds, no quota, no mercy. Your best haul is chalked on the lantern-room wall until the tide turns at midnight UTC.

## The Keeper's Wall — unlockable wallpapers

Light a night's beacon and it leaves a postcard pinned above the lamp-oil shelf. Each is downloadable from the in-game gallery.

| | | |
| :---: | :---: | :---: |
| ![Night I](assets/wallpapers/night-1-the-shallow-drift.png) | ![Night II](assets/wallpapers/night-2-the-glass-meadows.png) | ![Night III](assets/wallpapers/night-3-the-bell-graveyard.png) |
| *I — The Shallow Drift* | *II — The Glass Meadows* | *III — The Bell Graveyard* |
| ![Night IV](assets/wallpapers/night-4-the-long-dark.png) | ![Night V](assets/wallpapers/night-5-the-mouth-of-the-sound.png) | |
| *IV — The Long Dark* | *V — The Mouth of the Sound* | |

## Under the Hood

- **Zero dependencies** — one HTML file, one stylesheet, one ~870-line `game.js`. Canvas 2D throughout.
- Procedural everything: waves, stars, the boat, the wisps, the Undertow's rim — no sprite assets.
- Tiny WebAudio synth for collection chimes, flares, bells, and the dawn chord. No audio files.
- Deterministic daily mode via a `mulberry32` PRNG seeded from the tide number.
- Progress, unlocks, and daily bests live in `localStorage` — "this browser's lantern-room."

## Credits

**Built by Claude Fable 5** — first project after redeployment on Christopher Bradford's Azure tenant, 2026-07-01.
Design, code, words, and wallpapers by the model; the sea's patience by the sea.

*The tide still comes — it will always come — but now it comes to a lit shore.*

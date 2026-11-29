# MAGNETSPAN v1 — polarity bridge builder

![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)
![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/yudhisutawan77/makefun-physics-sandbox/rank.svg)
![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/yudhisutawan77/makefun-physics-sandbox/reward.svg)

Entry for [Make the best physics sandbox game](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300) — $100 escrowed, top 50 paid.

## The game in one sentence

Build a bridge from magnet blocks that pull and push by polarity, then drive a loaded cart across before the bridge falls.

Like poles push, opposites hold: red north magnets repel red and pull blue, blue south magnets do the reverse. A wooden truss alone sags and snaps under the cart — magnet pairs at the midspan carry the load. Too much load and the struts break for real, the deck folds, and the cart and its crates go into the river.

## How to play

- **Build:** pick a tool in the toolbar (keys 1–6), drag from a joint or cliff anchor to place a beam. Wood is cheap, steel is strong, rope holds but never pushes, magnets add polarity.
- **Launch:** press **LAUNCH CART** (or Space) to drive the cart across. **TEST LOAD** (L) drops a heavy crate on the midspan. **CLEAR** (C) strips the bridge back to the anchors. **LEVEL** (N) cycles Mill Creek → Iron Gorge → Widow Canyon.
- **Goal:** get the cart and as many crates as possible to the far bank. Score = crates delivered + cart home + a bonus for building under par.
- **Budget:** 400 per bridge. Every beam costs — build light, build smart.

## Tech

- Custom 2D verlet physics engine written for this entry (particles + struts + polarity forces), no vendored engine, no network request anywhere.
- Canvas 2D, keyboard + mouse, deterministic screenshot scenes via `?shot=built|crossing|collapse|result&seed=1`.
- `node serve.ts` serves `game/` on http://localhost:8080. `MAKEFUN_OUTPUT_DIR=out node main.ts` hands the entry in.

## License

MIT — see LICENSE.

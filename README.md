# Please Remain Pressurized

An early top-down co-op game about keeping one expandable orbital station alive.

[Download the game ZIP](https://github.com/CocoaSuite/please-remain-pressurized/releases/download/portable/Please-Remain-Pressurized.zip). Extract the ZIP and double-click **Please-Remain-Pressurized.html** in the extracted folder. On Windows, choose **Extract All** first. You can also [download the standalone HTML](https://github.com/CocoaSuite/please-remain-pressurized/releases/download/portable/Please-Remain-Pressurized.html) from the [portable release](https://github.com/CocoaSuite/please-remain-pressurized/releases/tag/portable). No install or game server required. For more predictable save storage, serve the repository at a stable localhost address.

## First repair

1. Hold A to go west from Command to Reactor. Stop when the fuse prompt appears and press E. Backup power lasts about 50 seconds.
2. Select a module and a free wall in Construction. Try Solar on the north wall. Building spends shared plates immediately.
3. Approach the new hatch and press E to open it. Wait for air to equalize before crossing. Below 25% air you lose health and eventually respawn in Command.
4. Walk to the console near the upper left of the new module and press E to connect it. Keep supply above demand. Cargo consoles replenish plates every minute. A new failure can occur every 90 seconds.

Move with WASD or drag on the map. E or Interact operates the closest eligible door or console. Use minus and plus for zoom. The host saves the station locally every 15 seconds and on exit. Crew positions reset on load. Clearing browser data or moving a local HTML file can lose access to the save.

## Direct co-op (experimental)

Each player opens their own copy. Host selects Co-op and Create invite. Send the outgoing code privately. Guest pastes it in the first field and selects Answer invite. Guest sends their outgoing code back. Host pastes it and selects Accept reply. Repeat with a fresh invite per guest. Keep the host tab active.

Only play with trusted friends. Codes can reveal network addresses. WebRTC uses public Google STUN for address discovery, with no TURN relay or lobby service. Some networks will not connect. Host disconnect ends the session. A guest returns to their own local station. Eight players is a configured ceiling, not a tested capacity.

## Development

The prototype uses native JavaScript modules and Canvas 2D with no runtime packages. Run `python -m http.server 8080 --bind 127.0.0.1` from the repository root and visit http://127.0.0.1:8080/. Run `node --test` for simulation tests. With Python Playwright, Chrome and the local server running, use `python tests/play.py` for two-client testing. Rebuild the portable file after source edits with `node build.js`.

## Milestones

- Prototype 0.1 — six connected rooms, movement, bulkheads, station-wide power, room air, console repairs, shared plates, four prefab modules, local persistence and manual WebRTC pairing.
- Next — verify internet play and reconnection, improve camera and navigation, add construction previews, staged assembly and separate wiring.
- Later — tool inventory and repair procedures, shift contracts, cargo logistics, line of sight, first creature and dynamic pathfinding.
- Longer term — module and monster editors, additional station systems, campaign export, voice chat and Windows packaging.

This version uses a single electrical bus and simplified room air levels. Module shells are instant. Only the wall used for attachment gets a hatch. There is no demolition or campaign reset button yet.

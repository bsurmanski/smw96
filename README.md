# SMW96 — Super Mario World Missing Exit Finder

Stuck at `95 / 96` in Super Mario World with no clue which normal or secret exit you missed? Drop your SNES `.srm` save file (or emulator savestate) to pinpoint every remaining exit instantly.

## Project Structure

- [`webapp/`](webapp/) — Zero-dependency, 100% client-side web app with all 96 ROM-verified exit flags mapped across all 9 worlds, Switch Palace indicators, secret-exit hints, automatic SRAM checksum validation, backup slot fallback, and savestate scanning (including gzipped Snes9x savestates).
- [`cli/`](cli/) — The original Python command-line script (`cli/smw96.py`).

## Web App (`webapp/`)

### Features

- **All 96 Exits Mapped**: Every normal exit, secret keyhole, Switch Palace, Star World exit, and Special Zone clear is mapped directly from Super Mario World's overworld event bit table (`$7E:1F02–$7E:1F0F`) — zero "unknown events".
- **All 3 Save Slots (`Mario A`, `Mario B`, `Mario C`)**: Reads primary slots (`0x000`, `0x08F`, `0x11E`), verifies the authentic SNES `0x5A5A` checksum complement, and falls back to the mirrored backup copy (`+0x1AD`) if a primary slot is corrupted.
- **Savestate Support**: Automatically gunzips gzip-compressed savestates (like Snes9x) in the browser and scans for embedded SMW save blocks — plus a manual hex offset override (`0x12af0`, etc.) if needed.
- **Secret-Exit Hints & World Breakdown**: Highlights every missing exit with authentic red-dot (2-exit) / yellow-dot (1-exit) markers and tips for notorious 95/96 misses (Cheese Bridge secret, Forest Ghost House secret, Star World normal exits, Valley Ghost House secret, etc.).
- **Theme-Aware & Embeddable**: Exports `mountSmw96App(container, options)` and respects `[data-theme="dark"]` for clean embedding into Hugo (`bsurmanski.ca`).

### Running Locally

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/webapp/`.

### Running Tests

```bash
node --test webapp/tests/*.test.mjs
```

## Legacy Python CLI (`cli/`)

```bash
python3 cli/smw96.py -f "Super Mario World (USA).srm"
python3 cli/smw96.py -f "Super Mario World (USA).srm" -s B -v
python3 cli/smw96.py -f "Super Mario World (USA).state98" -o 0x12af0
```

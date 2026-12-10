# RF Academy

Iris's illustrated RF notebook: zoom from the whole spectrum into entries with animations, equations with sliders,
real-world values and her own notes. Entries are Markdown in `notebook/` (open the folder in Obsidian).

Interactive lessons for Wi-Fi, microwave and satellite links and antennas: animated link view, oscilloscope, spectrum analyser,
constellation, scenarios, definitions with low and high values, and best practices.

```sh
docker compose up -d --build   # http://localhost:9810
npm ci && npm run dev          # development
npm test && npm run build      # dist/rf-academy.html opens without a server
```

Live site (after merge, with Pages enabled): https://mohammed-iris.github.io/rf-academy/ (the notebook app; mock-ups under `/mockups/`).

Mock-ups under review: Transmit Chain Bench (`/mockups/transmit-chain-bench.html`), Antenna Length Lab and the RF Engineer Roadmap.

Values are simplified for teaching. Power limits and band plans vary by country.
Companion to [rf-lab](https://github.com/mohammed-iris/rf-lab), which simulates a whole network on a map.

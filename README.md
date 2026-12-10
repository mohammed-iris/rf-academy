# RF Academy

Interactive lessons for Wi-Fi, microwave and satellite links and antennas: animated link view, oscilloscope, spectrum analyser,
constellation, scenarios, definitions with low and high values, and best practices.

```sh
docker compose up -d --build   # http://localhost:9810
npm ci && npm run dev          # development
npm test && npm run build      # dist/rf-academy.html opens without a server
```

Live site (after merge, with Pages enabled): https://mohammed-iris.github.io/rf-academy/ (mock-ups at the root, current app at `/app/`).

Values are simplified for teaching. Power limits and band plans vary by country.
Companion to [rf-lab](https://github.com/mohammed-iris/rf-lab), which simulates a whole network on a map.

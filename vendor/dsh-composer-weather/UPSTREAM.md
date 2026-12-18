# Vendored upstream: dsh-composer-weather

This directory contains the minimal upstream source subset needed to rebuild the
weather runtime and run the offline fixture in this repository.

- Upstream: <https://github.com/moonmoonCL/dsh-composer-weather>
- Version: `0.1.2` (MIT)
- Commit: `ce5b3dd1d9e00f29bc4ddfb3987ae643b5e51073`
- License: see [`LICENSE`](LICENSE); React vendor licenses are under `test/vendor/`

Included files:

- `client.js` — snow/rain ambient weather engine, config picker, React surfaces
- `test/harness.html`, `test/vendor/*` — offline fixture DOM shell and React runtime
- `package.json`, `README.md`, `LICENSE` — upstream metadata for attribution

`scripts/build_weather_bridge.mjs` extracts and adapts the upstream client into
`src/weather-runtime.js`, adding the Huawei theme's four manual modes + auto mode
(with session-state store), the original fire strip and the new cartoon hero
flag animation. The upstream attribution is also kept in the plugin root as
`LICENSE-dsh-composer-weather.txt`.
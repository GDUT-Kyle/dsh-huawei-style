// One-command build: regenerate the weather runtime from the vendored
// dsh-composer-weather engine, bundle client.js, and rebuild the test fixture.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
for (const script of ['build_weather_bridge.mjs', 'build_huawei_client.mjs', 'make_weather_fixture.mjs']) {
  console.log(`\n▶ ${script}`);
  const result = spawnSync(process.execPath, [join(here, script)], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
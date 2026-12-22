import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(__dirname, '..');
const clientDir = path.resolve(serverDir, '../client');
const clientPkg = path.join(clientDir, 'package.json');
const distIndex = path.join(clientDir, 'dist/index.html');

// When Render's Root Directory is set to `server/`, its default build command
// is `npm install`. This postinstall builds the React client so client/dist
// exists before the server starts (preventing the "index.html not found"
// warning and the SPA fallback serving HTML for missing CSS/JS assets).
if (!fs.existsSync(clientPkg)) {
  console.log('[postinstall] client package not found; skipping client build.');
  process.exit(0);
}

// Always rebuild so a cached/stale client bundle can never be served after a
// deploy. `--include=dev` below overrides NODE_ENV=production / omit=dev so Vite and
// Tailwind are installed even on production hosts like Render.
const env = { ...process.env };

function run(args, cwd) {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  console.log(`[postinstall] npm ${args.join(' ')} (cwd: ${cwd})`);
  const result = spawnSync(npm, args, {
    cwd,
    stdio: 'inherit',
    env,
    shell: process.platform === 'win32',
  });
  if (result.error) {
    console.error('[postinstall] failed to run npm:', result.error);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run(['install', '--include=dev', '--no-audit', '--no-fund'], clientDir);
run(['run', 'build'], clientDir);

if (!fs.existsSync(distIndex)) {
  console.error('[postinstall] client build finished but client/dist/index.html is missing.');
  process.exit(1);
}
console.log('[postinstall] client build complete.');

const { spawnSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const path = require('node:path');

const id = randomUUID().slice(0, 8);
const network = `cart-test-${id}`;
const mongo = `cart-mongo-${id}`;
const api = `cart-api-${id}`;
const image = process.env.TEST_IMAGE || 'shopping-cart:ci';

function docker(...args) {
  const result = spawnSync('docker', args, { encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`docker ${args.join(' ')} failed: ${result.stderr || result.stdout}`);
  }
  return result.stdout.trim();
}

async function waitForReady(url) {
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${url}/health`);
      if (response.ok && (await response.json()).status === 'ok') return;
    } catch { /* Container may still be starting. */ }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error('Container did not become healthy within 60 seconds');
}

async function main() {
  try {
    docker('build', '--build-arg', 'APP_VERSION=runtime-test', '--tag', image, '.');
    docker('network', 'create', network);
    docker('run', '-d', '--network', network, '--name', mongo, '--network-alias', 'mongo', 'mongo:7');
    docker('run', '-d', '--network', network, '--name', api, '-e', 'MONGO_URI=mongodb://mongo:27017',
      '-p', '127.0.0.1::3000', image);
    const port = docker('port', api, '3000/tcp').split(':').at(-1);
    const url = `http://127.0.0.1:${port}`;
    await waitForReady(url);
    const result = spawnSync(process.execPath, [path.join(__dirname, 'nightly-api.js')], {
      env: { ...process.env, STAGING_URL: url, EXPECTED_VERSION: 'runtime-test' }, stdio: 'inherit'
    });
    if (result.status !== 0) throw new Error('Container API smoke test failed');
    console.log(`Container runtime test passed at ${url}`);
  } finally {
    spawnSync('docker', ['rm', '-f', api, mongo], { stdio: 'ignore' });
    spawnSync('docker', ['network', 'rm', network], { stdio: 'ignore' });
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });

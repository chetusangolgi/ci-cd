const baseUrl = process.env.STAGING_URL?.replace(/\/$/, '');
if (!baseUrl) throw new Error('STAGING_URL is required');

async function main() {
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(5000) });
      if (response.ok && (await response.json()).status === 'ok') {
        if (process.env.EXPECTED_VERSION) {
          const version = await fetch(`${baseUrl}/version`, { signal: AbortSignal.timeout(5000) });
          if (!version.ok || (await version.json()).version !== process.env.EXPECTED_VERSION) {
            await new Promise(resolve => setTimeout(resolve, 2000));
            continue;
          }
        }
        console.log('Staging API is ready');
        return;
      }
    } catch { /* Deployment may still be starting. */ }
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  throw new Error('Staging API did not become ready within 120 seconds');
}

main().catch(error => { console.error(error); process.exitCode = 1; });

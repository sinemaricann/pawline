// Bundles the functions with the domain package. Firebase uploads only this folder,
// so workspace code must be inside the bundle, not in package.json.

import { build } from 'esbuild';

await build({
  entryPoints: [new URL('src/index.ts', import.meta.url).pathname],
  outfile: new URL('dist/index.js', import.meta.url).pathname,
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'esm',
  sourcemap: true,
  external: ['firebase-admin', 'firebase-functions'],
});

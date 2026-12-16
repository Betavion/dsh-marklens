import { build } from 'esbuild'
import { writeFile } from 'node:fs/promises'
import manifest from '../package.json' with { type: 'json' }

const bundle = await build({
  entryPoints: ['src/client.tsx'],
  bundle: true,
  platform: 'browser',
  target: 'es2022',
  format: 'cjs',
  external: ['react'],
  loader: { '.css': 'text' },
  write: false,
  legalComments: 'inline',
  charset: 'utf8',
  metafile: true,
})
for (const output of Object.values(bundle.metafile.outputs)) {
  if (output.imports.some((dep) => dep.path !== 'react')) throw Error('Unexpected client dependency')
}
const client = `// Generated from src/client.tsx by npm run build.
window.__ModuleLoader__.load({
  id: ${JSON.stringify(manifest.name)},
  factory(require) {
    'use strict';
    const module = { exports: {} };
${bundle.outputFiles[0].text}
    return module.exports.default;
  }
});
`
await writeFile(new URL('../client.js', import.meta.url), client)

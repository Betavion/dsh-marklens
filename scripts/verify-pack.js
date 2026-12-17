import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import manifest from '../package.json' with { type: 'json' }

const [report] = JSON.parse(await readFile(process.argv[2], 'utf8'))
const file = `${manifest.name}-${manifest.version}.tgz`
assert.equal(report.filename, file)
const bytes = await readFile(file)
assert.equal(`sha512-${createHash('sha512').update(bytes).digest('base64')}`, report.integrity)
const tar = (...args) => execFileSync('tar', args, { encoding: 'utf8' })
const contents = tar('-tzf', file).trim().split('\n').sort()
const required = [
  'package.json',
  'README.md',
  'README.en.md',
  'CONTRIBUTING.md',
  'docs/images/landscape.svg',
  'docs/images/tools.svg',
  'LICENSE',
  'SECURITY.md',
  'CHANGELOG.md',
  'icon.svg',
  'client.js',
  'index.js',
  'cordis.patch.yml',
  'locale/en.json',
  'locale/zh.json',
  'docs/ACCEPTANCE.md',
  'docs/VERIFICATION.md',
  'docs/ARCHITECTURE.md',
  'docs/PROTOCOL.md',
  'docs/PRIVACY.md',
]
assert.deepEqual(contents, required.map((name) => `package/${name}`).sort())
for (const path of required) {
  const packed = tar('-xOzf', file, `package/${path}`)
  assert.equal(packed, await readFile(path, 'utf8'), path)
  assert.ok(!packed.includes('dsh-image-annotator'), path)
  if (path.startsWith('locale/')) {
    const { meta } = JSON.parse(packed)
    assert.ok(meta.title.includes('MarkLens') && meta.description)
  }
}
const js = tar('-xOzf', file, 'package/client.js')
assert.ok(js.includes(`id: "${manifest.name}"`) && js.includes('window.__ModuleLoader__.load('))
assert.deepEqual([...new Set([...js.matchAll(/\brequire\("([^"]+)"\)/g)].map((m) => m[1]))], ['react'])
assert.doesNotMatch(js, /\.(?:submit|send)\(/)
assert.ok(!manifest.dependencies && !manifest.scripts.install && !manifest.scripts.postinstall)
assert.equal(manifest.engines.dsh, '^0.3.0-rc.1')
assert.ok(tar('-xOzf', file, 'package/cordis.patch.yml').includes(`name: ${manifest.name}`))
console.log(
  `Verified ${contents.length} packaged files. SHA-256: ${createHash('sha256').update(bytes).digest('hex')}`,
)

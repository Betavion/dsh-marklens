import { strict as assert } from 'node:assert'
import { appendFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import manifest from '../package.json' with { type: 'json' }
import lock from '../package-lock.json' with { type: 'json' }

// Keep GitHub outputs and npm channels bounded, even if someone pushes a malformed tag.
export function releasePlan(tag, version, lockedVersion) {
  const match = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(alpha|beta|rc)\.(0|[1-9]\d*))?$/.exec(tag)
  assert.ok(match, 'Use vX.Y.Z or vX.Y.Z-{alpha,beta,rc}.N')
  assert.equal(tag, `v${version}`, 'Tag and package version differ')
  assert.equal(lockedVersion, version, 'Lockfile and package version differ')
  return { channel: match[4] ?? 'latest', file: `dsh-marklens-${version}.tgz` }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(manifest.name, 'dsh-marklens')
  assert.equal(manifest.repository.url, 'git+https://github.com/Betavion/dsh-marklens.git')
  assert.equal(lock.packages[''].version, manifest.version)
  const tag = process.env.GITHUB_EVENT_NAME === 'workflow_dispatch' ? `v${manifest.version}` : process.argv[2]
  const { channel, file } = releasePlan(tag, manifest.version, lock.version)
  console.log(`${tag} → ${file} (${channel})`)
  if (process.env.GITHUB_OUTPUT)
    await appendFile(process.env.GITHUB_OUTPUT, `channel=${channel}\nfile=${file}\n`)
}

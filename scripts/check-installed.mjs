// Optional non-rendering integration check. Run with node --import tsx in the
// installed DSH shell. This is NOT the SlotCore instance in the user's page.
import assert from 'node:assert/strict'
import { readFile, realpath } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { id, seats } from '../src/integrations/dsh/seats.ts'

const { DSH_INSTALL_DIR, DSH_PROFILE_DIR } = process.env
assert.ok(DSH_INSTALL_DIR && DSH_PROFILE_DIR, 'Use the installed DSH shell')
const runtime = createRequire(join(DSH_INSTALL_DIR, 'package.json'))
const profile = createRequire(join(DSH_PROFILE_DIR, 'package.json'))
const version = runtime('./package.json').version
const pkg = profile(`${id}/package.json`)
assert.equal(pkg.name, id)
assert.equal(await realpath(profile.resolve(`${id}/client`)), await realpath('client.js'))
assert.equal(typeof (await import(pathToFileURL(profile.resolve(id)))).apply, 'function')
for (const lang of ['zh', 'en'])
  assert.ok(profile(`${id}/locale/${lang}.json`).meta.title.includes('MarkLens'))
console.log('Installed:', pkg.name, pkg.version, 'DSH:', version)

const resolve = (name) => runtime.resolve(`@deepseek-ai/dsh-client-ui-${name}`)
const { SlotCore } = await import(pathToFileURL(resolve('slots/src/client/index.ts')))
const contracts = {
  editor: 'sidebar-right/src/client/index.ts',
  title: 'sidebar-right/src/client/index.ts',
  file: 'sidebar-documentpreview/src/client/index.ts',
  dock: 'conversation/src/client/contract/slots.ts',
  hero: 'conversation/src/client/contract/slots.ts',
}
const specs = {}
const artifact = await readFile(profile.resolve(`${id}/client`), 'utf8')
for (const [key, file] of Object.entries(contracts)) {
  const { name } = seats[key]
  const source = await readFile(resolve(file), 'utf8')
  const declaration = source
    .split(`'${name}':`)
    .map((s) => s.trimStart())
    .slice(1)
    .map((s) => s.match(/^\{\s*kind: '(list|keyed)'[,;]\s*scope: '(session)'/))
    .find(Boolean)
  assert.ok(declaration, `No compatible declaration of ${name} in ${file}`)
  assert.ok(artifact.includes(JSON.stringify(name)), `Missing seat ${name} in installed output`)
  specs[name] = { kind: declaration[1], scope: declaration[2] }
}
// SlotCore treats components as opaque registration values. No React, DOM or
// application state is created here. Check acceptance and release, not visuals.
const registry = new SlotCore()
const release = registry.register({ name: 'root', children: specs }, Symbol('owner'))
try {
  for (const options of Object.values(seats)) {
    const marker = Symbol(options.name)
    const unregister = registry.register(options, marker)
    assert.equal(registry.entriesOfSlot(options.name)[0].component, marker)
    unregister()
    assert.equal(registry.entriesOfSlot(options.name).length, 0)
    console.log('SlotCore register/dispose:', options.name)
  }
} finally {
  release()
}

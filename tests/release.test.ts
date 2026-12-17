import assert from 'node:assert/strict'
import { test } from 'node:test'
// @ts-expect-error Release automation is plain Node.js, outside the client build.
import { releasePlan } from '../scripts/release.js'

test('release tags select a matching npm channel and immutable archive name', () => {
  for (const channel of ['alpha', 'beta', 'rc', 'latest']) {
    const version = channel === 'latest' ? '1.2.3' : `1.2.3-${channel}.4`
    assert.deepEqual(releasePlan(`v${version}`, version, version), {
      channel,
      file: `dsh-marklens-${version}.tgz`,
    })
  }
})

test('invalid, mismatched or unsafe tags and stale lockfiles cannot publish', () => {
  for (const tag of ['1.2.3', 'v1', 'v01.0.0', 'v1.0.0-beta.01', 'v1.0.0-foo.3', 'v1.2.3\nchannel=latest']) {
    assert.throws(() => releasePlan(tag, tag.slice(1), tag.slice(1)))
  }
  assert.throws(() => releasePlan('v1.2.4', '1.2.3', '1.2.3'))
  assert.throws(() => releasePlan('v1.2.3', '1.2.3', '1.2.2'))
})

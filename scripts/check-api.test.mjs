// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 WittyWilla and contributors

// node --test scripts/
import test from 'node:test'
import assert from 'node:assert/strict'
import { check, integrationProblems } from './check-api.mjs'

const version = (o = {}) => ({ version: '0.4.0', delivery: 'helper', api: 5, minServer: '0.8.0-alpha', maxServer: '0.8.x', ui: { pages: [] }, ...o })
const summary = { routes: 12, screens: ['/couch', '/couch/:id'], settings: ['Game PCs'], data: true, feature: 'games' }
const one = (...versions) => check({ modules: [{ id: 'wittycouch', versions }] })

test('an API 5 version a server installs has its integration summary', () => {
  assert.deepEqual(one(version({ integration: summary })).problems, [])
  assert.deepEqual(one(version({ integration: {} })).problems, []) // it adds nothing to a server, and says so
  const [p] = one(version()).problems
  assert.match(p, /wittycouch 0\.4\.0: .*no integration summary/)
  // A library is never installed on its own and carries none.
  assert.deepEqual(one(version({ delivery: 'library' })).problems, [])
})

test('an integration summary holds only what a server reads, within its limits', () => {
  assert.deepEqual(integrationProblems(summary), [])
  assert.deepEqual(integrationProblems({ ...summary, scans: ['games'] }), [])
  for (const bad of [
    null, [], 'twelve routes',
    { routes: -1 }, { routes: 1001 }, { routes: 1.5 },
    { screens: ['couch'] }, { screens: Array(65).fill('/a') }, { screens: '/couch' },
    { settings: ['Game\nPCs'] }, { settings: [' '] }, { settings: Array(33).fill('A') },
    { data: 'yes' }, { feature: 'Games!' }, { scans: ['Games'] }, { lifecycle: true },
  ]) {
    assert.notDeepEqual(integrationProblems(bad), [], JSON.stringify(bad))
  }
})

test('a version for module API 3 or 4 is refused: servers take API 5 and 6', () => {
  assert.match(one(version({ api: 4, integration: summary })).problems[0], /module API 4, and servers take 5 to 6/)
  assert.match(one(version({ version: '0.2.1', api: 3, minServer: '0.6.0-alpha', maxServer: '0.6.x' })).problems[0], /module API 3, and servers take 5 to 6/)
  assert.match(one(version({ api: 7, integration: summary })).problems[0], /module API 7, and servers take 5 to 6/)
})

test('the API range, minServer and status are still checked', () => {
  assert.match(one(version({ minServer: '0.7.0-alpha', integration: summary })).problems[0], /minServer must be 0\.8\.0-alpha/)
  assert.match(one(version({ status: 'incomplete', integration: summary })).problems[0], /statusNote/)
  assert.deepEqual(one(version({ ui: undefined, integration: summary })).noUI, ['wittycouch 0.4.0'])
})

// The 0.9 line: module API 6, made for 0.9.0-alpha to 0.9.x, with a status.
const v6 = (o = {}) => version({ version: '0.5.0', api: 6, minServer: '0.9.0-alpha', maxServer: '0.9.x', status: 'stable', integration: summary, ...o })

test('an API 6 version is made for 0.9: minServer 0.9.0-alpha or later, maxServer one series, and a status', () => {
  assert.deepEqual(one(v6()).problems, [])
  assert.deepEqual(one(v6({ minServer: '0.9.1', maxServer: '0.9.x', status: 'beta' })).problems, [])
  assert.match(one(v6({ minServer: '0.8.0-alpha' })).problems[0], /minServer must be 0\.9\.0-alpha or later/)
  assert.match(one(v6({ status: undefined })).problems[0], /says its status/)
  for (const max of ['0.x', '*', 'x', '1.x']) {
    assert.match(one(v6({ maxServer: max })).problems.join(' | '), /covers more than one series of servers: say 0\.9\.x/, max)
  }
  assert.match(one(v6({ maxServer: '0.8.x' })).problems.join(' | '), /stops before 0\.9\.0-alpha/)
  // A library part says the 0.9 range too, though no server installs it on its own.
  assert.deepEqual(one(v6({ delivery: 'library', integration: undefined })).problems, [])
  assert.match(one(v6({ delivery: 'library', integration: undefined, minServer: '0.1.0', maxServer: '0.1.x' })).problems.join(' | '), /minServer must be 0\.9\.0-alpha/)
})

test('both lines are listed side by side: 0.8 servers keep API 5, 0.9 servers take API 6', () => {
  const r = one(version({ integration: summary }), v6())
  assert.deepEqual(r.problems, [])
  assert.deepEqual(r.noNewest, [])
  assert.deepEqual(r.oldAPI, [])
  // Only the 0.8 line: listed, with a note that there's nothing for 0.9 yet.
  const old = one(version({ integration: summary }))
  assert.deepEqual(old.problems, [])
  assert.deepEqual(old.noNewest, ['wittycouch'])
  assert.deepEqual(old.oldAPI, ['wittycouch 0.4.0 (API 5)'])
})

test('with requireNewest, a first-party module with nothing for the newest server fails the catalogue', () => {
  const cat = (repo, ...versions) => ({ modules: [{ id: 'wittycouch', repo, versions }] })
  const only08 = version({ integration: summary })
  assert.deepEqual(check(cat('wittywilla/WittyCouch', only08)).problems, [])
  assert.match(check(cat('wittywilla/WittyCouch', only08), { requireNewest: true }).problems[0], /wittycouch: no listed version fits server 0\.9\.0-alpha, and it is a first-party module/)
  assert.deepEqual(check(cat('wittywilla/WittyCouch', only08, v6()), { requireNewest: true }).problems, [])
  // Someone else's module is only noted, and a module listed with no versions at all isn't counted.
  assert.deepEqual(check(cat('someone/WittyCouch', only08), { requireNewest: true }).problems, [])
  assert.deepEqual(check(cat('wittywilla/WittyCouch'), { requireNewest: true }).problems, [])
  // A withdrawn 0.9 version doesn't count.
  assert.equal(check(cat('wittywilla/WittyCouch', only08, v6({ withdrawn: true })), { requireNewest: true }).problems.length, 1)
})

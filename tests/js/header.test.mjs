/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The header script's pure helpers, loaded without a DOM:  node --test tests/js
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const source = readFileSync(new URL('../../js/header_app_menu-main.js', import.meta.url), 'utf8')
const context = {}
context.globalThis = context
runInNewContext(source, context)
const h = context.HeaderAppMenuInternals

const ids = (list) => Array.from(list, (entry) => entry.id)

test('a personal order wins over the admin default', () => {
	assert.deepEqual([...h.preferredOrder(['b', 'a'], ['a', 'b'])], ['b', 'a'])
	assert.deepEqual([...h.preferredOrder([], ['a', 'b'])], ['a', 'b'])
	assert.deepEqual([...h.preferredOrder(null, null)], [])
})

test('unlisted apps keep Nextcloud order at the end', () => {
	const entries = ['dashboard', 'files', 'photos', 'deck', 'talk'].map((id) => ({ id }))
	assert.deepEqual(ids(h.sortByOrder(entries, ['deck', 'files', 'gone'])), ['deck', 'files', 'dashboard', 'photos', 'talk'])
	assert.deepEqual(ids(h.sortByOrder(entries, [])), ids(entries))
})

test('moving next to another app', () => {
	const list = ['a', 'b', 'c', 'd']
	assert.deepEqual([...h.moveNextTo(list, 'a', 'c', false)], ['b', 'a', 'c', 'd'])
	assert.deepEqual([...h.moveNextTo(list, 'a', 'c', true)], ['b', 'c', 'a', 'd'])
	assert.deepEqual([...h.moveNextTo(list, 'd', 'a', false)], ['d', 'a', 'b', 'c'])
	assert.deepEqual([...h.moveNextTo(list, 'a', 'a', true)], list)
	assert.deepEqual([...h.moveNextTo(list, 'x', 'a', true)], list)
})

test('dropping next to an app puts the dragged app where that one lives', () => {
	assert.deepEqual([...h.overflowAfterMove(['c'], 'a', 'c')], ['c', 'a'], 'into the hidden group')
	assert.deepEqual([...h.overflowAfterMove(['a', 'c'], 'a', 'b')], ['c'], 'back into the bar')
	assert.deepEqual([...h.overflowAfterMove(['c'], 'a', 'b')], ['c'], 'within the bar')
})

test('how many icons fit', () => {
	assert.equal(h.fitCount(500, 50, 20, true), 9, 'one slot kept for the more button')
	assert.equal(h.fitCount(500, 50, 20, false), 10)
	assert.equal(h.fitCount(500, 50, 3, true), 3)
	assert.equal(h.fitCount(40, 50, 3, true), 0)
	assert.equal(h.fitCount(0, 50, 3, true), 0)
	assert.equal(h.fitCount(499.6, 50, 20, false), 10, 'sub-pixel widths round in our favour')
})

test('core navigation entries are normalised', () => {
	const raw = {
		files: { id: 'files', href: '/apps/files/', name: 'Files', icon: '/f.svg', type: 'link', active: true, unread: 2, app: 'files' },
		action: { id: 'office-text', href: '/x', name: 'Text', type: 'action' },
		settings: { id: 'profile', href: '/u/a', type: 'settings' },
		broken: { id: '', href: '/y' },
		external: { id: 'external_index1', href: 'https://example.com', name: '', target: '_blank' },
	}
	const apps = h.normalizeEntries(raw)
	assert.deepEqual(ids(apps), ['files', 'external_index1'])
	assert.equal(apps[0].active, true)
	assert.equal(apps[0].unread, 2)
	assert.equal(apps[1].name, 'external_index1')
	assert.equal(apps[1].external, true)
	assert.deepEqual(ids(h.normalizeEntries(raw, true)), ['office-text'])
})

test('apps are split into bar and overflow in order', () => {
	const apps = ['a', 'b', 'c', 'd'].map((id) => ({ id }))
	const { bar, pinned } = h.splitApps(apps, ['c', 'a'])
	assert.deepEqual(ids(bar), ['b', 'd'])
	assert.deepEqual(ids(pinned), ['a', 'c'])
})

test('icon URLs cannot break out of url()', () => {
	assert.equal(h.cssUrl('/a.svg'), 'url("/a.svg")')
	assert.equal(h.cssUrl('/a") ; x:("\n'), 'url("/a\\") ; x:(\\"")')
})

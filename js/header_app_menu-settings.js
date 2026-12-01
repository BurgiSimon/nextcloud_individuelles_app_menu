/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The admin form (Administration > Header app menu) and the personal form
 * (Personal > Appearance and accessibility). One script for both: they share the
 * sortable app list and differ in where they save and what they fall back to.
 * The template's root element says which form this is (data-mode).
 */
(function (root) {
	'use strict'

	const APP_ID = 'header_app_menu'
	const CLS = 'header-app-menu-settings'

	// ---- helpers

	function t(text, vars) {
		if (typeof root.t !== 'function') {
			return text.replace(/{(\w+)}/g, (match, key) => (vars && key in vars ? String(vars[key]) : match))
		}
		return root.t(APP_ID, text, vars, undefined, { escape: false, sanitize: false })
	}

	function loadState(key, fallback) {
		const input = document.getElementById('initial-state-' + APP_ID + '-' + key)
		if (!input || typeof input.value !== 'string') {
			return fallback
		}
		try {
			const bytes = Uint8Array.from(root.atob(input.value), (char) => char.charCodeAt(0))
			return JSON.parse(new TextDecoder().decode(bytes))
		} catch (error) {
			return fallback
		}
	}

	function stringList(value) {
		if (!Array.isArray(value)) {
			return []
		}
		const seen = new Set()
		return value.filter((id) => typeof id === 'string' && id !== '' && !seen.has(id) && seen.add(id))
	}

	function sameList(first, second) {
		return first.length === second.length && first.every((value, index) => value === second[index])
	}

	function sameSet(first, second) {
		return first.length === second.length && first.every((value) => second.includes(value))
	}

	function sortIds(entries, order) {
		const rank = new Map()
		stringList(order).forEach((id, index) => rank.set(id, index))
		return entries
			.map((entry, index) => ({ id: entry.id, index }))
			.sort((a, b) => {
				const rankA = rank.has(a.id) ? rank.get(a.id) : Number.POSITIVE_INFINITY
				const rankB = rank.has(b.id) ? rank.get(b.id) : Number.POSITIVE_INFINITY
				return rankA !== rankB ? rankA - rankB : a.index - b.index
			})
			.map((item) => item.id)
	}

	function moveBy(ids, id, offset) {
		const index = ids.indexOf(id)
		const target = index + offset
		if (index < 0 || target < 0 || target >= ids.length) {
			return ids.slice()
		}
		const next = ids.slice()
		next.splice(index, 1)
		next.splice(target, 0, id)
		return next
	}

	function moveNextTo(ids, fromId, toId, after) {
		if (fromId === toId || !ids.includes(fromId) || !ids.includes(toId)) {
			return ids.slice()
		}
		const next = ids.filter((id) => id !== fromId)
		next.splice(next.indexOf(toId) + (after ? 1 : 0), 0, fromId)
		return next
	}

	function cssUrl(url) {
		return 'url("' + String(url).replace(/[\n\r\f]/g, '').replace(/["\\]/g, '\\$&') + '")'
	}

	function requestToken() {
		const token = document.head && document.head.dataset ? document.head.dataset.requesttoken : ''
		if (typeof token === 'string' && token !== '') {
			return token
		}
		return root.OC && typeof root.OC.requestToken === 'string' ? root.OC.requestToken : ''
	}

	function apiUrl(path) {
		const route = '/apps/' + APP_ID + '/api' + path
		if (root.OC && typeof root.OC.generateUrl === 'function') {
			return root.OC.generateUrl(route)
		}
		return (typeof root._oc_webroot === 'string' ? root._oc_webroot : '') + '/index.php' + route
	}

	async function api(method, path, body) {
		const headers = { requesttoken: requestToken(), Accept: 'application/json' }
		const init = { method, headers, credentials: 'same-origin' }
		if (body !== undefined) {
			headers['Content-Type'] = 'application/json'
			init.body = JSON.stringify(body)
		}
		const response = await root.fetch(apiUrl(path), init)
		if (!response.ok) {
			throw new Error('HTTP ' + response.status)
		}
		return response.json()
	}

	function normalizeEntries(raw) {
		if (!Array.isArray(raw)) {
			return []
		}
		return raw
			.filter((entry) => entry && typeof entry === 'object' && typeof entry.id === 'string' && entry.id !== '')
			.map((entry) => ({
				id: entry.id,
				name: typeof entry.name === 'string' && entry.name !== '' ? entry.name : entry.id,
				icon: typeof entry.icon === 'string' ? entry.icon : '',
			}))
	}

	// ---- the sortable list, shared by both forms

	/**
	 * @param {HTMLElement} list
	 * @param {{ entries: Array, idPrefix: string, onChange: Function, isLocked: Function }} options
	 */
	function createSortableList(list, options) {
		const byId = new Map(options.entries.map((entry) => [entry.id, entry]))
		let ids = []
		let hidden = []
		let dragId = null

		function render() {
			const locked = options.isLocked()
			const items = []
			ids.forEach((id, index) => {
				const entry = byId.get(id)
				if (entry) {
					items.push(renderItem(entry, index === 0, index === ids.length - 1, locked))
				}
			})
			list.replaceChildren(...items)
			list.setAttribute('aria-disabled', locked ? 'true' : 'false')
		}

		function renderItem(entry, isFirst, isLast, locked) {
			const item = document.createElement('li')
			item.className = CLS + '__item'
			item.draggable = !locked
			item.dataset.id = entry.id

			const icon = document.createElement('span')
			icon.className = CLS + '__icon'
			icon.setAttribute('aria-hidden', 'true')
			if (entry.icon !== '') {
				icon.style.setProperty('--header-app-menu-icon', cssUrl(entry.icon))
			}

			const name = document.createElement('span')
			name.className = CLS + '__name'
			name.textContent = entry.name

			// Nextcloud draws `input.checkbox + label::before`, so the input must precede its label.
			const hide = document.createElement('span')
			hide.className = CLS + '__hide'
			const box = document.createElement('input')
			box.type = 'checkbox'
			box.className = 'checkbox'
			box.id = options.idPrefix + '-' + entry.id.replace(/[^A-Za-z0-9_-]/g, '-')
			box.dataset.hide = entry.id
			box.checked = hidden.includes(entry.id)
			box.disabled = locked
			const caption = document.createElement('label')
			caption.htmlFor = box.id
			caption.textContent = t('Hide in overflow')
			caption.setAttribute('aria-label', t('Hide {app} in overflow', { app: entry.name }))
			hide.append(box, caption)
			// A row that is draggable swallows clicks on the checkbox in some browsers.
			const draggable = !locked
			hide.addEventListener('pointerenter', () => { item.draggable = false })
			hide.addEventListener('pointerleave', () => { item.draggable = draggable })

			const up = moveButton('up', '↑', t('Move {app} up', { app: entry.name }), locked || isFirst)
			const down = moveButton('down', '↓', t('Move {app} down', { app: entry.name }), locked || isLast)

			item.append(icon, name, hide, up, down)
			return item
		}

		function moveButton(direction, symbol, label, disabled) {
			const button = document.createElement('button')
			button.type = 'button'
			button.className = CLS + '__move'
			button.dataset.move = direction
			button.setAttribute('aria-label', label)
			button.title = label
			button.textContent = symbol
			button.disabled = disabled
			return button
		}

		function itemOf(target) {
			return target instanceof Element ? target.closest('.' + CLS + '__item') : null
		}

		function clearDropMarks() {
			for (const item of list.querySelectorAll('.' + CLS + '__item--drop-before, .' + CLS + '__item--drop-after')) {
				item.classList.remove(CLS + '__item--drop-before', CLS + '__item--drop-after')
			}
		}

		function dropsAfter(event, item) {
			const rect = item.getBoundingClientRect()
			return rect.height > 0 && event.clientY > rect.top + rect.height / 2
		}

		list.addEventListener('click', (event) => {
			const button = event.target instanceof Element ? event.target.closest('button[data-move]') : null
			const item = itemOf(button)
			if (!button || !item || options.isLocked()) {
				return
			}
			ids = moveBy(ids, item.dataset.id, button.dataset.move === 'up' ? -1 : 1)
			render()
			// Keep the keyboard where it was, on the same app's button.
			const same = list.querySelector('.' + CLS + '__item[data-id="' + CSS.escape(item.dataset.id) + '"] button[data-move="' + button.dataset.move + '"]')
			const fallback = list.querySelector('.' + CLS + '__item[data-id="' + CSS.escape(item.dataset.id) + '"] button:not([disabled])')
			;(same && !same.disabled ? same : fallback)?.focus()
			options.onChange()
		})
		list.addEventListener('change', (event) => {
			const box = event.target
			if (!(box instanceof HTMLInputElement) || !box.dataset.hide || options.isLocked()) {
				return
			}
			hidden = box.checked
				? hidden.concat(hidden.includes(box.dataset.hide) ? [] : [box.dataset.hide])
				: hidden.filter((id) => id !== box.dataset.hide)
			options.onChange()
		})
		list.addEventListener('dragstart', (event) => {
			const item = itemOf(event.target)
			if (!item || options.isLocked()) {
				event.preventDefault()
				return
			}
			dragId = item.dataset.id
			if (event.dataTransfer) {
				event.dataTransfer.setData('text/plain', dragId)
				event.dataTransfer.effectAllowed = 'move'
			}
		})
		list.addEventListener('dragover', (event) => {
			const item = itemOf(event.target)
			if (dragId === null || !item || item.dataset.id === dragId) {
				return
			}
			event.preventDefault()
			clearDropMarks()
			item.classList.add(dropsAfter(event, item) ? CLS + '__item--drop-after' : CLS + '__item--drop-before')
		})
		list.addEventListener('drop', (event) => {
			const item = itemOf(event.target)
			const fromId = dragId
			dragId = null
			clearDropMarks()
			if (!item || !fromId || item.dataset.id === fromId || options.isLocked()) {
				return
			}
			event.preventDefault()
			ids = moveNextTo(ids, fromId, item.dataset.id, dropsAfter(event, item))
			render()
			options.onChange()
		})
		list.addEventListener('dragend', () => {
			dragId = null
			clearDropMarks()
		})

		return {
			get ids() { return ids.slice() },
			get hidden() { return ids.filter((id) => hidden.includes(id)).concat(hidden.filter((id) => !ids.includes(id))) },
			set(nextIds, nextHidden) {
				ids = nextIds.slice()
				hidden = stringList(nextHidden)
				render()
			},
			render,
		}
	}

	// ---- admin form

	function bootAdmin(rootEl) {
		const entries = normalizeEntries(loadState('entries', []))
		const settings = loadState('settings', {}) || {}
		const list = rootEl.querySelector('#header-app-menu-order')
		const save = rootEl.querySelector('#header-app-menu-save')
		const reset = rootEl.querySelector('#header-app-menu-reset')
		const status = rootEl.querySelector('#header-app-menu-status')
		const menuStatus = rootEl.querySelector('#header-app-menu-default-menu-status')
		const radios = Array.from(rootEl.querySelectorAll('input[name="header-app-menu-default-menu"]'))

		const nextcloudIds = entries.map((entry) => entry.id)
		let savedOrder = stringList(settings.defaultOrder)
		let savedHidden = stringList(settings.defaultOverflow)
		let request = 0
		let menuRequest = 0
		let defaultUseOriginal = settings.defaultUseOriginalMenu === true

		const sortable = createSortableList(list, {
			entries,
			idPrefix: 'header-app-menu-admin-hide',
			isLocked: () => false,
			onChange: update,
		})

		function update() {
			save.disabled = entries.length === 0
			reset.disabled = savedOrder.length === 0 && savedHidden.length === 0
				&& sameList(sortable.ids, nextcloudIds) && sortable.hidden.length === 0
		}

		save.addEventListener('click', async () => {
			const current = ++request
			status.textContent = ''
			try {
				const [order, overflow] = await Promise.all([
					api('PUT', '/admin/order', { order: sortable.ids }),
					api('PUT', '/admin/overflow', { overflow: sortable.hidden }),
				])
				if (current !== request) {
					return
				}
				savedOrder = stringList(order && order.order)
				savedHidden = stringList(overflow && overflow.overflow)
				sortable.set(sortIds(entries, savedOrder), savedHidden)
				update()
				status.textContent = t('Saved')
			} catch (error) {
				if (current === request) {
					status.textContent = t('Could not save the order')
				}
			}
		})

		reset.addEventListener('click', async () => {
			const current = ++request
			const previous = { ids: sortable.ids, hidden: sortable.hidden, savedOrder, savedHidden }
			const clearOverflow = savedHidden.length > 0
			sortable.set(nextcloudIds, [])
			savedOrder = []
			savedHidden = []
			update()
			status.textContent = ''
			try {
				await Promise.all([
					api('DELETE', '/admin/order'),
					clearOverflow ? api('DELETE', '/admin/overflow') : null,
				])
				if (current === request) {
					status.textContent = t('Using the Nextcloud order')
				}
			} catch (error) {
				if (current !== request) {
					return
				}
				savedOrder = previous.savedOrder
				savedHidden = previous.savedHidden
				sortable.set(previous.ids, previous.hidden)
				update()
				status.textContent = t('Could not save the order')
			}
		})

		for (const radio of radios) {
			radio.checked = (radio.value === 'original') === defaultUseOriginal
			radio.addEventListener('change', async () => {
				if (!radio.checked) {
					return
				}
				const value = radio.value === 'original'
				const previous = defaultUseOriginal
				const current = ++menuRequest
				menuStatus.textContent = ''
				try {
					const result = await api('PUT', '/admin/menu', { useOriginalMenu: value })
					if (current !== menuRequest) {
						return
					}
					defaultUseOriginal = result && result.useOriginalMenu === true
					menuStatus.textContent = defaultUseOriginal
						? t('Users without their own choice now get the original apps menu.')
						: t('Users without their own choice now get the app icons in the header.')
				} catch (error) {
					if (current !== menuRequest) {
						return
					}
					defaultUseOriginal = previous
					for (const other of radios) {
						other.checked = (other.value === 'original') === previous
					}
					menuStatus.textContent = t('Could not save the setting')
				}
			})
		}

		sortable.set(sortIds(entries, savedOrder), savedHidden)
		update()
	}

	// ---- personal form

	function bootPersonal(rootEl) {
		const entries = normalizeEntries(loadState('entries', []))
		const settings = loadState('settings', null)
		if (!settings || Array.isArray(settings)) {
			return
		}
		const list = rootEl.querySelector('#header-app-menu-order')
		const save = rootEl.querySelector('#header-app-menu-save')
		const reset = rootEl.querySelector('#header-app-menu-reset')
		const status = rootEl.querySelector('#header-app-menu-status')
		const original = rootEl.querySelector('#header-app-menu-original')
		const hideOverflow = rootEl.querySelector('#header-app-menu-hide-overflow')
		const hideUtility = rootEl.querySelector('#header-app-menu-hide-utility')
		const defaultHint = rootEl.querySelector('#header-app-menu-default-hint')
		const followDefault = rootEl.querySelector('#header-app-menu-follow-default')

		const defaultOrder = stringList(settings.defaultOrder)
		const defaultOverflow = stringList(settings.defaultOverflow)
		const defaultUseOriginal = settings.defaultUseOriginalMenu === true
		let savedOrder = stringList(settings.userOrder)
		let customOverflow = Array.isArray(settings.userOverflow)
		let savedHidden = customOverflow ? stringList(settings.userOverflow) : defaultOverflow.slice()
		let hasMenuChoice = settings.hasMenuChoice === true
		let orderRequest = 0
		let menuRequest = 0

		original.checked = settings.useOriginalMenu === true
		hideOverflow.checked = settings.hideOverflowButton === true
		hideUtility.checked = settings.hideUtilityEntry === true

		const locked = () => original.checked === true
		const adminIds = () => sortIds(entries, defaultOrder)
		const sortable = createSortableList(list, {
			entries,
			idPrefix: 'header-app-menu-personal-hide',
			isLocked: locked,
			onChange: update,
		})

		function followsAdmin() {
			return savedOrder.length === 0 && sameList(sortable.ids, adminIds())
				&& !customOverflow && sameSet(sortable.hidden, defaultOverflow)
		}

		function update() {
			const isLocked = locked()
			rootEl.classList.toggle(CLS + '--locked', isLocked)
			hideOverflow.disabled = isLocked
			hideUtility.disabled = isLocked
			save.disabled = isLocked || entries.length === 0
			reset.disabled = isLocked || followsAdmin()
			defaultHint.textContent = hasMenuChoice
				? (defaultUseOriginal
					? t('Your administrator\'s default is the original apps menu.')
					: t('Your administrator\'s default is the app icons in the header.'))
				: t('This follows the default of your administrator.')
			followDefault.hidden = !hasMenuChoice
		}

		function setLockedAndRender() {
			update()
			sortable.render()
		}

		save.addEventListener('click', async () => {
			if (locked()) {
				return
			}
			const current = ++orderRequest
			const ids = sortable.ids
			const hidden = sortable.hidden
			const saveOverflow = customOverflow || !sameSet(hidden, defaultOverflow)
			status.textContent = ''
			try {
				const results = await Promise.all([
					api('PUT', '/order', { order: ids }),
					saveOverflow ? api('PUT', '/overflow', { overflow: hidden }) : null,
				])
				if (current !== orderRequest) {
					return
				}
				savedOrder = stringList(results[0] && results[0].order)
				if (saveOverflow) {
					savedHidden = stringList(results[1] && results[1].overflow)
					customOverflow = true
				}
				sortable.set(savedOrder.length > 0 ? sortIds(entries, savedOrder) : adminIds(), savedHidden)
				update()
				status.textContent = t('Saved. Reload the page to see the new order in the header.')
			} catch (error) {
				if (current === orderRequest) {
					status.textContent = t('Could not save the order')
				}
			}
		})

		reset.addEventListener('click', async () => {
			if (locked()) {
				return
			}
			const current = ++orderRequest
			const previous = { ids: sortable.ids, hidden: sortable.hidden, savedOrder, savedHidden, customOverflow }
			const hadOrder = savedOrder.length > 0
			const hadOverflow = customOverflow
			savedOrder = []
			savedHidden = defaultOverflow.slice()
			customOverflow = false
			sortable.set(adminIds(), defaultOverflow)
			update()
			status.textContent = ''
			try {
				await Promise.all([
					hadOrder ? api('DELETE', '/order') : null,
					hadOverflow ? api('DELETE', '/overflow') : null,
				])
				if (current === orderRequest) {
					status.textContent = defaultOrder.length > 0 ? t('Using the admin order') : t('Using the Nextcloud order')
				}
			} catch (error) {
				if (current !== orderRequest) {
					return
				}
				savedOrder = previous.savedOrder
				savedHidden = previous.savedHidden
				customOverflow = previous.customOverflow
				sortable.set(previous.ids, previous.hidden)
				update()
				status.textContent = t('Could not save the order')
			}
		})

		/**
		 * @param {object} body the flags to change
		 * @param {Function} rollback restores the inputs when saving fails
		 */
		async function saveFlags(body, rollback) {
			const current = ++menuRequest
			status.textContent = ''
			setLockedAndRender()
			try {
				const result = await api('PUT', '/menu', body)
				if (current !== menuRequest) {
					return
				}
				original.checked = result.useOriginalMenu === true
				hideOverflow.checked = result.hideOverflowButton === true
				hideUtility.checked = result.hideUtilityEntry === true
				hasMenuChoice = result.hasMenuChoice === true
				setLockedAndRender()
				status.textContent = t('Reload the page to apply this.')
			} catch (error) {
				if (current !== menuRequest) {
					return
				}
				rollback()
				setLockedAndRender()
				status.textContent = t('Could not save the setting')
			}
		}

		original.addEventListener('change', () => {
			const value = original.checked
			saveFlags({ useOriginalMenu: value }, () => { original.checked = !value })
		})
		hideOverflow.addEventListener('change', () => {
			const value = hideOverflow.checked
			saveFlags({ hideOverflowButton: value }, () => { hideOverflow.checked = !value })
		})
		hideUtility.addEventListener('change', () => {
			const value = hideUtility.checked
			saveFlags({ hideUtilityEntry: value }, () => { hideUtility.checked = !value })
		})
		followDefault.addEventListener('click', () => {
			const value = original.checked
			original.checked = defaultUseOriginal
			saveFlags({ useOriginalMenu: null }, () => { original.checked = value })
		})

		sortable.set(sortIds(entries, savedOrder.length > 0 ? savedOrder : defaultOrder), savedHidden)
		update()
	}

	function boot() {
		const admin = document.getElementById('header-app-menu-admin')
		if (admin) {
			bootAdmin(admin)
		}
		const personal = document.getElementById('header-app-menu-personal')
		if (personal) {
			bootPersonal(personal)
		}
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot)
	} else {
		boot()
	}
})(globalThis)

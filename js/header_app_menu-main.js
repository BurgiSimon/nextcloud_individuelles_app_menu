/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The header icon bar. Plain JavaScript, no build step: BeforeTemplateRenderedListener
 * loads this file on every logged-in page whose user gets the icon bar.
 *
 * Data comes from initial state: core's own "apps" list (the same one Nextcloud's
 * apps menu draws) and this app's "menu" state (orders and overflow choices).
 * The bar replaces Nextcloud's apps menu only once it is mounted; CSS hides the
 * original menu through :has(), so a failure here leaves Nextcloud's menu in place.
 */
(function (root) {
	'use strict'

	const APP_ID = 'header_app_menu'
	const CLS = 'header-app-menu'
	const MENU_ID = CLS + '-overflow'

	// ------------------------------------------------------------------
	// Pure helpers (no DOM). Exported for tests when there is no document.
	// ------------------------------------------------------------------

	/**
	 * @param {unknown} value
	 * @return {string[]} unique non-empty strings, in order
	 */
	function stringList(value) {
		if (!Array.isArray(value)) {
			return []
		}
		const seen = new Set()
		const ids = []
		for (const id of value) {
			if (typeof id === 'string' && id !== '' && !seen.has(id)) {
				seen.add(id)
				ids.push(id)
			}
		}
		return ids
	}

	function sameList(first, second) {
		return first.length === second.length && first.every((value, index) => value === second[index])
	}

	/**
	 * A personal order wins; without one the admin default applies.
	 */
	function preferredOrder(userOrder, defaultOrder) {
		const own = stringList(userOrder)
		return own.length > 0 ? own : stringList(defaultOrder)
	}

	/**
	 * Entries named in `order` come first, in that order. All others follow in the
	 * order they arrived in (Nextcloud's order), so newly installed apps show up at
	 * the end instead of disappearing.
	 *
	 * @template {{ id: string }} T
	 * @param {T[]} entries
	 * @param {unknown} order
	 * @return {T[]}
	 */
	function sortByOrder(entries, order) {
		const rank = new Map()
		stringList(order).forEach((id, index) => rank.set(id, index))
		if (rank.size === 0) {
			return entries.slice()
		}
		return entries
			.map((entry, index) => ({ entry, index }))
			.sort((a, b) => {
				const rankA = rank.has(a.entry.id) ? rank.get(a.entry.id) : Number.POSITIVE_INFINITY
				const rankB = rank.has(b.entry.id) ? rank.get(b.entry.id) : Number.POSITIVE_INFINITY
				return rankA !== rankB ? rankA - rankB : a.index - b.index
			})
			.map((item) => item.entry)
	}

	/**
	 * Move `fromId` right before `toId`, or right after it when `after` is true.
	 *
	 * @param {string[]} ids
	 * @return {string[]}
	 */
	function moveNextTo(ids, fromId, toId, after) {
		if (fromId === toId || !ids.includes(fromId) || !ids.includes(toId)) {
			return ids.slice()
		}
		const next = ids.filter((id) => id !== fromId)
		let index = next.indexOf(toId)
		if (after) {
			index += 1
		}
		next.splice(index, 0, fromId)
		return next
	}

	/**
	 * Dropping an app next to another one puts it where that one lives: in the bar
	 * or in the "Hidden in overflow" group.
	 *
	 * @param {string[]} overflow
	 * @return {string[]}
	 */
	function overflowAfterMove(overflow, fromId, toId) {
		const fromHidden = overflow.includes(fromId)
		const toHidden = overflow.includes(toId)
		if (toHidden && !fromHidden) {
			return overflow.concat(fromId)
		}
		if (!toHidden && fromHidden) {
			return overflow.filter((id) => id !== fromId)
		}
		return overflow.slice()
	}

	/**
	 * How many icons of `size` pixels fit into `width`, keeping one slot for the
	 * overflow button when it is shown.
	 */
	function fitCount(width, size, count, reserveMore) {
		if (!(width > 0) || !(size > 0) || !(count > 0)) {
			return 0
		}
		const slots = Math.floor((width + 0.5) / size)
		return Math.max(0, Math.min(count, reserveMore ? slots - 1 : slots))
	}

	/**
	 * @param {string} url
	 * @return {string} a CSS url() value
	 */
	function cssUrl(url) {
		return 'url("' + String(url).replace(/[\n\r\f]/g, '').replace(/["\\]/g, '\\$&') + '")'
	}

	/**
	 * Core's "apps" initial state, reduced to what the bar needs.
	 *
	 * @param {unknown} raw array or object of navigation entries
	 * @param {boolean} actions true to keep only "action" entries instead of apps
	 */
	function normalizeEntries(raw, actions = false) {
		const list = Array.isArray(raw) ? raw : (raw && typeof raw === 'object' ? Object.values(raw) : [])
		const result = []
		const seen = new Set()
		for (const entry of list) {
			if (!entry || typeof entry !== 'object') {
				continue
			}
			const { id, href } = entry
			if (typeof id !== 'string' || id === '' || typeof href !== 'string' || href === '' || seen.has(id)) {
				continue
			}
			const isAction = entry.type === 'action'
			if (actions ? !isAction : (isAction || entry.type === 'settings')) {
				continue
			}
			seen.add(id)
			const unread = Number(entry.unread)
			result.push({
				id,
				app: typeof entry.app === 'string' && entry.app !== '' ? entry.app : id,
				name: typeof entry.name === 'string' && entry.name !== '' ? entry.name : id,
				href,
				icon: typeof entry.icon === 'string' ? entry.icon : '',
				active: entry.active === true,
				unread: Number.isFinite(unread) && unread > 0 ? unread : 0,
				external: entry.target === true || entry.target === '_blank',
			})
		}
		return result
	}

	/**
	 * Split the ordered apps into the bar and the "Hidden in overflow" group.
	 */
	function splitApps(apps, overflow) {
		const hidden = new Set(overflow)
		const bar = []
		const pinned = []
		for (const app of apps) {
			(hidden.has(app.id) ? pinned : bar).push(app)
		}
		return { bar, pinned }
	}

	const internals = {
		stringList,
		sameList,
		preferredOrder,
		sortByOrder,
		moveNextTo,
		overflowAfterMove,
		fitCount,
		cssUrl,
		normalizeEntries,
		splitApps,
	}

	if (!root.document) {
		root.HeaderAppMenuInternals = internals
		return
	}

	// ------------------------------------------------------------------
	// Nextcloud glue
	// ------------------------------------------------------------------

	const doc = root.document
	const OC = () => root.OC || {}

	/** Plain-text translation; the result is only ever used as textContent. */
	function t(app, text, vars) {
		if (typeof root.t !== 'function') {
			return text.replace(/{(\w+)}/g, (match, key) => (vars && key in vars ? String(vars[key]) : match))
		}
		return root.t(app, text, vars, undefined, { escape: false, sanitize: false })
	}

	function n(app, singular, plural, count, vars) {
		if (typeof root.n !== 'function') {
			return t(app, count === 1 ? singular : plural, vars)
		}
		return root.n(app, singular, plural, count, vars, { escape: false, sanitize: false })
	}

	function loadState(app, key, fallback) {
		const input = doc.getElementById('initial-state-' + app + '-' + key)
		if (!input || typeof input.value !== 'string') {
			return fallback
		}
		try {
			const binary = root.atob(input.value)
			const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
			return JSON.parse(new TextDecoder().decode(bytes))
		} catch (error) {
			return fallback
		}
	}

	function webroot() {
		return typeof root._oc_webroot === 'string' ? root._oc_webroot : ''
	}

	function generateUrl(path) {
		try {
			if (typeof OC().generateUrl === 'function') {
				return OC().generateUrl(path)
			}
		} catch (error) {
			// fall through
		}
		return webroot() + '/index.php' + path
	}

	function imagePath(app, file) {
		try {
			if (typeof OC().imagePath === 'function') {
				return OC().imagePath(app, file)
			}
		} catch (error) {
			// fall through
		}
		return webroot() + '/' + app + '/img/' + file + '.svg'
	}

	function requestToken() {
		const token = doc.head && doc.head.dataset ? doc.head.dataset.requesttoken : ''
		if (typeof token === 'string' && token !== '') {
			return token
		}
		return typeof OC().requestToken === 'string' ? OC().requestToken : ''
	}

	async function api(method, path, body) {
		const headers = { requesttoken: requestToken(), Accept: 'application/json' }
		const init = { method, headers, credentials: 'same-origin' }
		if (body !== undefined) {
			headers['Content-Type'] = 'application/json'
			init.body = JSON.stringify(body)
		}
		const response = await root.fetch(generateUrl('/apps/' + APP_ID + '/api' + path), init)
		if (!response.ok) {
			throw new Error('HTTP ' + response.status)
		}
		return response.json()
	}

	function isAdmin() {
		try {
			if (typeof OC().isUserAdmin === 'function') {
				return OC().isUserAdmin() === true
			}
		} catch (error) {
			// fall through
		}
		return root._oc_isadmin === true
	}

	function isRtl() {
		const html = doc.documentElement
		return html.dir === 'rtl' || html.getAttribute('dir') === 'rtl'
	}

	function focus(element) {
		if (element && typeof element.focus === 'function') {
			element.focus({ focusVisible: true })
		}
	}

	function el(tag, className, attributes) {
		const element = doc.createElement(tag)
		if (className) {
			element.className = className
		}
		for (const [name, value] of Object.entries(attributes || {})) {
			if (value === undefined || value === null || value === false) {
				continue
			}
			element.setAttribute(name, value === true ? '' : String(value))
		}
		return element
	}

	function glyph(icon) {
		const span = el('span', CLS + '__glyph', { 'aria-hidden': 'true' })
		if (typeof icon === 'string' && icon !== '') {
			span.classList.add(CLS + '__glyph--mask')
			span.style.setProperty('--header-app-menu-icon', cssUrl(icon))
		}
		return span
	}

	function accessibleName(app) {
		if (app.unread > 0) {
			return app.name + ', ' + n('core', '{count} notification', '{count} notifications', app.unread, { count: app.unread })
		}
		return app.name
	}

	// ------------------------------------------------------------------
	// The menu
	// ------------------------------------------------------------------

	function createMenu(nav) {
		const menuState = loadState(APP_ID, 'menu', {}) || {}
		const settingsNav = loadState('core', 'settingsNavEntries', {}) || {}

		const state = {
			base: normalizeEntries(loadState('core', 'apps', [])),
			actions: normalizeEntries(loadState('core', 'navigationActions', []), true),
			userOrder: stringList(menuState.userOrder),
			defaultOrder: stringList(menuState.defaultOrder),
			userOverflow: Array.isArray(menuState.userOverflow) ? stringList(menuState.userOverflow) : null,
			defaultOverflow: stringList(menuState.defaultOverflow),
			hideOverflowButton: menuState.hideOverflowButton === true,
			utility: null,
			ordering: false,
			open: false,
			visible: Number.POSITIVE_INFINITY,
		}

		if (menuState.hideUtilityEntry !== true) {
			if (isAdmin()) {
				state.utility = {
					id: 'more-apps',
					name: t('core', 'More apps'),
					href: generateUrl('/settings/apps'),
					icon: imagePath('core', 'actions/add'),
					active: !!(settingsNav.core_apps && settingsNav.core_apps.active),
					external: false,
				}
			} else if (loadState('core', 'appStoreLinkShown', false) === true) {
				state.utility = {
					id: 'app-store',
					name: t('core', 'App store'),
					href: 'https://apps.nextcloud.com/',
					icon: imagePath('core', 'actions/add'),
					active: false,
					external: true,
				}
			}
		}

		const moreLabel = t(APP_ID, 'More apps')
		const status = el('div', CLS + '__status hidden-visually', { role: 'status' })
		let lastLayoutWidth = -1
		let drag = null
		let pendingDrop = null
		let orderRequest = 0
		let overflowRequest = 0

		// ---- derived values

		function overflowIds() {
			return state.userOverflow !== null ? state.userOverflow : state.defaultOverflow
		}

		function orderedApps() {
			return sortByOrder(state.base, preferredOrder(state.userOrder, state.defaultOrder))
		}

		function hasPersonalChoice() {
			return state.userOrder.length > 0 || state.userOverflow !== null
		}

		function headerSize() {
			const value = Number.parseFloat(root.getComputedStyle(doc.documentElement).getPropertyValue('--header-height'))
			return Number.isFinite(value) && value > 0 ? value : 50
		}

		function announce(message, isError) {
			status.textContent = ''
			root.setTimeout(() => {
				status.textContent = message
			}, 50)
			if (isError && OC().Notification && typeof OC().Notification.showTemporary === 'function') {
				OC().Notification.showTemporary(message, { type: 'error' })
			}
		}

		// ---- rendering

		function renderEntry(app) {
			const item = el('li', CLS + '__entry', { 'data-id': app.id })
			item.classList.toggle(CLS + '__entry--active', app.active)
			const link = el('a', CLS + '__link', {
				href: app.href,
				'aria-label': accessibleName(app),
				'aria-current': app.active ? 'page' : null,
				draggable: state.ordering ? 'true' : 'false',
				target: app.external ? '_blank' : null,
				rel: app.external ? 'noopener noreferrer' : null,
				'data-id': app.id,
			})
			const unread = el('span', CLS + '__unread', { 'aria-hidden': 'true', hidden: app.unread <= 0 })
			const label = el('span', CLS + '__label', { 'aria-hidden': 'true' })
			label.textContent = app.name
			link.append(glyph(app.icon), unread, label)
			item.append(link)
			return item
		}

		function renderMenuLink(entry, reorderable) {
			const link = el('a', CLS + '__overflow-link', {
				href: entry.href,
				role: 'menuitem',
				title: entry.name,
				'aria-current': entry.active ? 'page' : null,
				draggable: reorderable && state.ordering ? 'true' : null,
				'data-id': reorderable ? entry.id : null,
				target: entry.external ? '_blank' : null,
				rel: entry.external ? 'noopener noreferrer' : null,
			})
			link.classList.toggle(CLS + '__overflow-link--active', entry.active === true)
			const label = el('span', CLS + '__overflow-label')
			label.textContent = entry.name
			link.append(glyph(entry.icon), label)
			if (entry.unread > 0) {
				link.append(el('span', CLS + '__overflow-unread', { 'aria-hidden': 'true' }))
				link.setAttribute('aria-label', accessibleName(entry))
			}
			return link
		}

		function separator() {
			return el('div', CLS + '__overflow-separator', { role: 'separator' })
		}

		function renderOverflow(spilled, pinned) {
			const menu = el('div', CLS + '__overflow', {
				id: MENU_ID,
				role: 'menu',
				'aria-label': moreLabel,
				hidden: !state.open,
			})

			for (const app of spilled) {
				menu.append(renderMenuLink(app, true))
			}

			const showPinned = pinned.length > 0 || state.ordering
			if (showPinned) {
				if (spilled.length > 0) {
					menu.append(separator())
				}
				const heading = t(APP_ID, 'Hidden in overflow')
				const group = el('div', CLS + '__overflow-hidden', { role: 'group', 'aria-label': heading })
				const title = el('div', CLS + '__overflow-heading', { 'aria-hidden': 'true' })
				title.textContent = heading
				group.append(title)
				if (pinned.length === 0) {
					const empty = el('div', CLS + '__overflow-empty')
					empty.textContent = t(APP_ID, 'Drag an app here to keep it in this menu')
					group.append(empty)
				}
				for (const app of pinned) {
					group.append(renderMenuLink(app, true))
				}
				menu.append(group)
			}

			if (state.utility) {
				if (spilled.length > 0 && !showPinned) {
					menu.append(separator())
				}
				menu.append(renderMenuLink(state.utility, false))
			}

			if (state.actions.length > 0) {
				if (menu.children.length > 0) {
					menu.append(separator())
				}
				const heading = t(APP_ID, 'Quick actions')
				const group = el('div', CLS + '__overflow-actions', { role: 'group', 'aria-label': heading })
				const title = el('div', CLS + '__overflow-heading', { 'aria-hidden': 'true' })
				title.textContent = heading
				group.append(title)
				for (const action of state.actions) {
					group.append(renderMenuLink(action, false))
				}
				menu.append(group)
			}

			if (menu.children.length > 0) {
				menu.append(separator())
			}

			const toggle = el('button', CLS + '__order-toggle', {
				type: 'button',
				role: 'menuitemcheckbox',
				'aria-checked': state.ordering ? 'true' : 'false',
				'data-action': 'toggle-ordering',
			})
			toggle.textContent = t(APP_ID, 'Allow order modification')
			menu.append(toggle)

			if (state.ordering) {
				const hint = el('div', CLS + '__overflow-hint')
				hint.textContent = t(APP_ID, 'Drag icons to reorder them. Press Alt and an arrow key to move the focused icon.')
				menu.append(hint)
			}

			const reset = el('button', CLS + '__use-admin-order', {
				type: 'button',
				role: 'menuitem',
				disabled: !hasPersonalChoice(),
				'data-action': 'reset',
			})
			reset.textContent = t(APP_ID, 'Use admin order')
			menu.append(reset)

			return menu
		}

		/**
		 * Rebuild the bar. Cheap (a few dozen nodes), and it keeps the DOM a plain
		 * function of the state. Focus is carried over by a key.
		 */
		function render(focusKey) {
			const key = focusKey !== undefined ? focusKey : activeKey()
			const apps = orderedApps()
			const { bar, pinned } = splitApps(apps, overflowIds())
			const visibleCount = Math.min(bar.length, state.visible)
			const shown = bar.slice(0, visibleCount)
			const spilled = bar.slice(visibleCount)

			const list = el('ul', CLS + '__list')
			for (const app of shown) {
				list.append(renderEntry(app))
			}

			const more = el('div', CLS + '__more', { hidden: state.hideOverflowButton })
			const moreActive = spilled.some((app) => app.active) || pinned.some((app) => app.active)
				|| !!(state.utility && state.utility.active)
			more.classList.toggle(CLS + '__more--active', moreActive)
			const button = el('button', CLS + '__more-button', {
				type: 'button',
				'aria-haspopup': 'menu',
				'aria-expanded': state.open ? 'true' : 'false',
				'aria-controls': MENU_ID,
				'aria-label': moreLabel,
				title: moreLabel,
			})
			button.append(glyph(imagePath('core', 'actions/more')))
			if (spilled.some((app) => app.unread > 0) || pinned.some((app) => app.unread > 0)) {
				button.append(el('span', CLS + '__unread', { 'aria-hidden': 'true' }))
			}
			more.append(button)
			if (!state.hideOverflowButton) {
				more.append(renderOverflow(spilled, pinned))
			}

			nav.classList.toggle(CLS + '--ordering', state.ordering)
			nav.replaceChildren(list, more, status)

			markTruncatedLabels(list)
			if (state.open) {
				placeOverflow()
			}
			if (key) {
				restoreFocus(key)
			}
		}

		function activeKey() {
			const active = doc.activeElement
			if (!active || !nav.contains(active)) {
				return null
			}
			if (active.dataset && active.dataset.action) {
				return 'action:' + active.dataset.action
			}
			if (active.classList.contains(CLS + '__more-button')) {
				return 'more'
			}
			const id = active.getAttribute('data-id') || (active.closest('[data-id]') && active.closest('[data-id]').getAttribute('data-id'))
			return id ? 'id:' + id : null
		}

		function restoreFocus(key) {
			let target = null
			if (key === 'more') {
				target = nav.querySelector('.' + CLS + '__more-button')
			} else if (key.startsWith('action:')) {
				target = nav.querySelector('[data-action="' + CSS.escape(key.slice(7)) + '"]')
			} else if (key.startsWith('id:')) {
				const id = CSS.escape(key.slice(3))
				target = nav.querySelector('.' + CLS + '__link[data-id="' + id + '"]')
					|| (state.open ? nav.querySelector('.' + CLS + '__overflow-link[data-id="' + id + '"]') : null)
					|| nav.querySelector('.' + CLS + '__more-button')
			}
			focus(target)
		}

		function markTruncatedLabels(list) {
			for (const label of list.querySelectorAll('.' + CLS + '__label')) {
				const truncated = label.scrollWidth > label.clientWidth + 1
				label.closest('.' + CLS + '__entry').classList.toggle(CLS + '__entry--truncated', truncated)
			}
		}

		function placeOverflow() {
			const menu = nav.querySelector('.' + CLS + '__overflow')
			if (!menu || menu.hidden) {
				return
			}
			menu.classList.remove(CLS + '__overflow--align-start')
			const rect = menu.getBoundingClientRect()
			const viewport = doc.documentElement.clientWidth
			const outside = isRtl() ? rect.right > viewport : rect.left < 0
			menu.classList.toggle(CLS + '__overflow--align-start', outside)
		}

		// ---- layout

		/**
		 * The width the bar may use: its own box, minus whatever other header parts
		 * reach into it. Nextcloud 34 lets the search field grow from the end of the
		 * header over the start on narrow screens.
		 */
		function availableWidth() {
			const own = nav.getBoundingClientRect()
			let width = own.width
			const header = nav.closest('#header')
			if (!header || !(width > 0)) {
				return Math.max(0, Math.floor(width))
			}
			const rtl = isRtl()
			for (const other of header.querySelectorAll('.header-center > *, .header-end > *, .unified-search-menu, .unified-search-input')) {
				const rect = other.getBoundingClientRect()
				if (!(rect.width > 0) || nav.contains(other) || other.contains(nav)) {
					continue
				}
				if (!rtl && rect.left > own.left && rect.left < own.right) {
					width = Math.min(width, rect.left - own.left)
				} else if (rtl && rect.right < own.right && rect.right > own.left) {
					width = Math.min(width, own.right - rect.right)
				}
			}
			return Math.max(0, Math.floor(width))
		}

		function layout(force) {
			const width = availableWidth()
			if (!force && width === lastLayoutWidth) {
				return
			}
			lastLayoutWidth = width
			const { bar } = splitApps(orderedApps(), overflowIds())
			const visible = fitCount(width, headerSize(), bar.length, !state.hideOverflowButton)
			if (visible !== state.visible || force) {
				state.visible = visible
				render()
			}
		}

		// ---- open / close

		function setOpen(open, focusFirst) {
			if (state.hideOverflowButton) {
				open = false
			}
			if (state.open === open) {
				if (open && focusFirst) {
					focus(menuItems()[0])
				}
				return
			}
			state.open = open
			render()
			if (open && focusFirst) {
				focus(menuItems()[0])
			}
		}

		function menuItems() {
			const menu = nav.querySelector('.' + CLS + '__overflow')
			if (!menu || menu.hidden) {
				return []
			}
			return Array.from(menu.querySelectorAll('[role="menuitem"]:not([disabled]), [role="menuitemcheckbox"]'))
		}

		function barLinks() {
			return Array.from(nav.querySelectorAll('.' + CLS + '__link'))
		}

		function moreButton() {
			return nav.querySelector('.' + CLS + '__more-button:not([hidden])')
		}

		// ---- persistence

		async function persistOrder(ids, focusId) {
			const previous = state.userOrder
			state.userOrder = ids.slice()
			render(focusId ? 'id:' + focusId : undefined)
			layout(true)
			const request = ++orderRequest
			try {
				const result = await api('PUT', '/order', { order: ids })
				if (request === orderRequest) {
					state.userOrder = stringList(result && result.order)
				}
			} catch (error) {
				if (request === orderRequest) {
					state.userOrder = previous
					render()
					layout(true)
					announce(t(APP_ID, 'Could not save the app order'), true)
				}
			}
		}

		async function persistOverflow(ids) {
			const previous = state.userOverflow
			state.userOverflow = ids.slice()
			render()
			layout(true)
			const request = ++overflowRequest
			try {
				const result = await api('PUT', '/overflow', { overflow: ids })
				if (request === overflowRequest) {
					state.userOverflow = stringList(result && result.overflow)
				}
			} catch (error) {
				if (request === overflowRequest) {
					state.userOverflow = previous
					render()
					layout(true)
					announce(t(APP_ID, 'Could not save which apps stay in the overflow menu'), true)
				}
			}
		}

		async function resetToAdmin() {
			const hadOrder = state.userOrder.length > 0
			const hadOverflow = state.userOverflow !== null
			if (!hadOrder && !hadOverflow) {
				return
			}
			const previous = { userOrder: state.userOrder, userOverflow: state.userOverflow }
			state.userOrder = []
			state.userOverflow = null
			orderRequest++
			overflowRequest++
			render('action:toggle-ordering')
			layout(true)
			try {
				const tasks = []
				if (hadOrder) {
					tasks.push(api('DELETE', '/order'))
				}
				if (hadOverflow) {
					tasks.push(api('DELETE', '/overflow'))
				}
				await Promise.all(tasks)
				announce(t(APP_ID, 'Using the admin order'))
			} catch (error) {
				state.userOrder = previous.userOrder
				state.userOverflow = previous.userOverflow
				render()
				layout(true)
				announce(t(APP_ID, 'Could not save the app order'), true)
			}
		}

		function applyMove(fromId, toId, after, focusId) {
			const ids = orderedApps().map((app) => app.id)
			const nextIds = moveNextTo(ids, fromId, toId, after)
			const overflow = overflowIds()
			const nextOverflow = overflowAfterMove(overflow, fromId, toId)
			if (!sameList(nextOverflow, overflow)) {
				persistOverflow(nextOverflow)
			}
			if (!sameList(nextIds, ids)) {
				persistOrder(nextIds, focusId)
			}
		}

		// ---- drag and drop (only while ordering)

		function draggableTarget(target) {
			if (!(target instanceof Element)) {
				return null
			}
			const item = target.closest('.' + CLS + '__entry, .' + CLS + '__overflow-link[data-id]')
			return item && nav.contains(item) ? item : null
		}

		function inHiddenGroup(target) {
			return target instanceof Element && !!target.closest('.' + CLS + '__overflow-hidden')
		}

		function dropsAfter(event, item) {
			const rect = item.getBoundingClientRect()
			if (item.closest('.' + CLS + '__overflow')) {
				return event.clientY > rect.top + rect.height / 2
			}
			const after = event.clientX > rect.left + rect.width / 2
			return isRtl() ? !after : after
		}

		function clearDropMarks() {
			for (const marked of nav.querySelectorAll('.' + CLS + '__drop-before, .' + CLS + '__drop-after, .' + CLS + '__overflow-hidden--drop')) {
				marked.classList.remove(CLS + '__drop-before', CLS + '__drop-after', CLS + '__overflow-hidden--drop')
			}
		}

		function onDragStart(event) {
			const item = state.ordering ? draggableTarget(event.target) : null
			if (!item) {
				return
			}
			drag = item.getAttribute('data-id')
			if (event.dataTransfer) {
				event.dataTransfer.setData('text/plain', drag)
				event.dataTransfer.effectAllowed = 'move'
			}
		}

		function onDragOver(event) {
			if (!state.ordering || drag === null) {
				return
			}
			const item = draggableTarget(event.target)
			const id = item ? item.getAttribute('data-id') : null
			if (item && id !== drag) {
				event.preventDefault()
				clearDropMarks()
				item.classList.add(dropsAfter(event, item) ? CLS + '__drop-after' : CLS + '__drop-before')
				return
			}
			if (!item && inHiddenGroup(event.target)) {
				event.preventDefault()
				clearDropMarks()
				nav.querySelector('.' + CLS + '__overflow-hidden').classList.add(CLS + '__overflow-hidden--drop')
				return
			}
			if (item && id === drag) {
				event.preventDefault()
				clearDropMarks()
			}
		}

		function onDrop(event) {
			const fromId = drag
			if (!state.ordering || fromId === null) {
				return
			}
			event.preventDefault()
			const item = draggableTarget(event.target)
			if (item) {
				const toId = item.getAttribute('data-id')
				if (toId && toId !== fromId) {
					pendingDrop = { fromId, toId, after: dropsAfter(event, item) }
				}
			} else if (inHiddenGroup(event.target) && !overflowIds().includes(fromId)) {
				pendingDrop = { fromId, pin: true }
			}
			clearDropMarks()
			// dragend normally applies it; this covers browsers that drop dragend on a detached node
			root.setTimeout(applyPendingDrop, 0)
		}

		function onDragEnd() {
			drag = null
			clearDropMarks()
			applyPendingDrop()
		}

		function applyPendingDrop() {
			const change = pendingDrop
			pendingDrop = null
			drag = null
			if (!change) {
				return
			}
			if (change.pin) {
				persistOverflow(overflowIds().concat(change.fromId))
				return
			}
			applyMove(change.fromId, change.toId, change.after)
		}

		// ---- keyboard

		function direction(key) {
			const rtl = isRtl()
			if (key === 'ArrowRight') {
				return rtl ? -1 : 1
			}
			if (key === 'ArrowLeft') {
				return rtl ? 1 : -1
			}
			if (key === 'ArrowDown') {
				return 1
			}
			if (key === 'ArrowUp') {
				return -1
			}
			return 0
		}

		/** Alt + arrow while ordering: move the focused app one place within its group. */
		function onReorderKey(event) {
			if (!state.ordering || !event.altKey) {
				return false
			}
			const step = direction(event.key)
			const item = draggableTarget(doc.activeElement)
			if (step === 0 || !item) {
				return false
			}
			const id = item.getAttribute('data-id')
			const { bar, pinned } = splitApps(orderedApps(), overflowIds())
			const group = (overflowIds().includes(id) ? pinned : bar).map((app) => app.id)
			const index = group.indexOf(id)
			const neighbour = group[index + step]
			if (index < 0 || neighbour === undefined) {
				return false
			}
			event.preventDefault()
			applyMove(id, neighbour, step > 0, id)
			return true
		}

		function onKeyDown(event) {
			if (onReorderKey(event) || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) {
				return
			}
			const active = doc.activeElement
			if (!(active instanceof HTMLElement) || !nav.contains(active)) {
				return
			}
			const items = menuItems()
			const inMenu = items.includes(active)

			if (event.key === 'Escape' && state.open) {
				event.preventDefault()
				setOpen(false)
				focus(moreButton())
				return
			}
			if (inMenu) {
				const index = items.indexOf(active)
				let target = null
				if (event.key === 'ArrowDown') {
					target = items[(index + 1) % items.length]
				} else if (event.key === 'ArrowUp') {
					target = index === 0 ? moreButton() : items[index - 1]
				} else if (event.key === 'Home') {
					target = items[0]
				} else if (event.key === 'End') {
					target = items[items.length - 1]
				}
				if (target) {
					event.preventDefault()
					focus(target)
				}
				return
			}

			const row = barLinks()
			const button = moreButton()
			if (button) {
				row.push(button)
			}
			const index = row.indexOf(active)
			if (index < 0) {
				return
			}
			if (event.key === 'ArrowDown') {
				if (!state.hideOverflowButton) {
					event.preventDefault()
					setOpen(true, true)
				}
				return
			}
			const step = event.key === 'Home' ? -Infinity : event.key === 'End' ? Infinity : direction(event.key)
			if (step === 0 || event.key === 'ArrowUp') {
				return
			}
			event.preventDefault()
			const next = step === -Infinity ? row[0] : step === Infinity ? row[row.length - 1] : row[index + step]
			if (next) {
				focus(next)
			}
		}

		// ---- pointer

		function onClick(event) {
			const target = event.target instanceof Element ? event.target : null
			if (!target) {
				return
			}
			const button = target.closest('button')
			if (button && nav.contains(button)) {
				if (button.classList.contains(CLS + '__more-button')) {
					event.preventDefault()
					// detail 0: keyboard activation, so move focus into the menu
					setOpen(!state.open, event.detail === 0)
					return
				}
				const action = button.getAttribute('data-action')
				if (action === 'toggle-ordering') {
					event.preventDefault()
					state.ordering = !state.ordering
					if (state.ordering) {
						const active = barLinks().find((link) => link.getAttribute('aria-current') === 'page')
						render()
						focus(active ? nav.querySelector('.' + CLS + '__link[data-id="' + CSS.escape(active.getAttribute('data-id')) + '"]') : barLinks()[0])
					} else {
						render('action:toggle-ordering')
					}
					return
				}
				if (action === 'reset') {
					event.preventDefault()
					resetToAdmin()
					return
				}
			}
			if (target.closest('a') && target.closest('.' + CLS + '__overflow')) {
				state.open = false
				render()
			}
		}

		function onDocumentPointerDown(event) {
			if (!state.open || !(event.target instanceof Node)) {
				return
			}
			const more = nav.querySelector('.' + CLS + '__more')
			if ((more && more.contains(event.target)) || (state.ordering && nav.contains(event.target))) {
				return
			}
			state.open = false
			render(null)
		}

		// ---- unread counters

		function updateUnread(id, counter) {
			const value = Number(counter)
			const unread = Number.isFinite(value) && value > 0 ? value : 0
			let changed = false
			for (const app of state.base) {
				if ((app.app === id || app.id === id) && app.unread !== unread) {
					app.unread = unread
					changed = true
				}
			}
			if (changed) {
				render()
			}
		}

		function wrapNavigationCounter() {
			const oc = root.OC
			if (!oc || (typeof oc.setNavigationCounter === 'function' && oc.setNavigationCounter.__headerAppMenu)) {
				return
			}
			const original = oc.setNavigationCounter
			const wrapped = function (id, counter) {
				if (typeof original === 'function') {
					original.call(this, id, counter)
				}
				updateUnread(id, counter)
			}
			wrapped.__headerAppMenu = true
			oc.setNavigationCounter = wrapped
		}

		/** Apps that change the navigation at runtime announce it on the event bus. */
		function subscribeRefresh() {
			const bus = root._nc_event_bus
			if (!bus || typeof bus.subscribe !== 'function') {
				return
			}
			bus.subscribe('nextcloud:app-menu.refresh', (payload) => {
				const apps = normalizeEntries(payload && payload.apps)
				if (apps.length > 0) {
					state.base = apps
					layout(true)
				}
			})
		}

		// ---- start

		nav.addEventListener('click', onClick)
		nav.addEventListener('keydown', onKeyDown)
		nav.addEventListener('dragstart', onDragStart)
		nav.addEventListener('dragover', onDragOver)
		nav.addEventListener('drop', onDrop)
		nav.addEventListener('dragend', onDragEnd)
		doc.addEventListener('pointerdown', onDocumentPointerDown)
		doc.addEventListener('keydown', (event) => {
			if (event.key === 'Escape' && state.open && !nav.contains(doc.activeElement)) {
				setOpen(false)
			}
		})

		render()
		layout(true)
		if (typeof root.ResizeObserver === 'function') {
			new root.ResizeObserver(() => layout(false)).observe(nav)
		}
		// Other header parts can move into the bar without the bar itself resizing.
		root.addEventListener('resize', () => layout(false))
		// Fonts and the header itself may settle after the first frame.
		root.addEventListener('load', () => layout(true))

		wrapNavigationCounter()
		root.setTimeout(wrapNavigationCounter, 0)
		root.addEventListener('load', () => root.setTimeout(wrapNavigationCounter, 0))
		subscribeRefresh()

		return { state, render, layout }
	}

	function mount() {
		const logo = doc.getElementById('nextcloud')
		const start = logo ? logo.closest('.header-start') : null
		if (!logo || !start || start.querySelector('.' + CLS)) {
			return
		}
		// Only replace a menu Nextcloud actually draws; other layouts keep theirs.
		if (!start.querySelector('.app-menu, #header-start__appmenu')) {
			return
		}
		if (normalizeEntries(loadState('core', 'apps', [])).length === 0) {
			return
		}
		const nav = doc.createElement('nav')
		nav.className = CLS
		nav.setAttribute('aria-label', t('core', 'Applications menu'))
		logo.after(nav)
		root.HeaderAppMenu = createMenu(nav)
	}

	if (doc.readyState === 'loading') {
		doc.addEventListener('DOMContentLoaded', mount)
	} else {
		mount()
	}
})(globalThis)

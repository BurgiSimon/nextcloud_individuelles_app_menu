/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Browser tests for Header app menu against a real Nextcloud with the app enabled.
 * They need an admin and a normal account (see playwright.config.ts) and reset both
 * accounts' menu settings before and after every test.
 */

import { type APIRequestContext, expect, type Page, request as playwrightRequest, test } from '@playwright/test'

const ROOT = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:8080'
const BASE = ROOT + '/index.php/'
const ADMIN = { user: process.env.NEXTCLOUD_ADMIN ?? 'admin', password: process.env.NEXTCLOUD_ADMIN_PASSWORD ?? 'admin' }
const USER = { user: process.env.NEXTCLOUD_USER ?? 'alice', password: process.env.NEXTCLOUD_USER_PASSWORD ?? 'alicepass1234' }
type Account = typeof ADMIN

const API = 'apps/header_app_menu/api'

async function apiAs(account: Account): Promise<APIRequestContext> {
	return playwrightRequest.newContext({
		baseURL: BASE,
		httpCredentials: { username: account.user, password: account.password, send: 'always' },
		extraHTTPHeaders: { 'OCS-APIRequest': 'true' },
	})
}

async function resetAll(): Promise<void> {
	const admin = await apiAs(ADMIN)
	await admin.delete(`${API}/admin/order`)
	await admin.delete(`${API}/admin/overflow`)
	await admin.put(`${API}/admin/menu`, { data: { useOriginalMenu: false } })
	await admin.put(`${API}/admin/labels`, { data: { alwaysShowLabels: false } })
	for (const account of [ADMIN, USER]) {
		const context = await apiAs(account)
		await context.delete(`${API}/order`)
		await context.delete(`${API}/overflow`)
		const response = await context.put(`${API}/menu`, {
			data: { useOriginalMenu: null, alwaysShowLabels: null, hideOverflowButton: false },
		})
		expect(response.ok()).toBeTruthy()
	}
}

async function setLanguage(account: Account, language: string): Promise<void> {
	const context = await apiAs(account)
	const response = await context.put(`${ROOT}/ocs/v2.php/cloud/users/${account.user}`, {
		form: { key: 'language', value: language },
	})
	expect(response.ok()).toBeTruthy()
}

async function login(page: Page, account: Account): Promise<void> {
	await page.goto('login')
	await page.locator('#user').fill(account.user)
	await page.locator('#password').fill(account.password)
	await page.locator('button[type="submit"]').click()
	await page.waitForURL(/apps\//)
}

function bar(page: Page) {
	return page.getByRole('navigation', { name: 'Applications menu' })
}

async function barNames(page: Page): Promise<string[]> {
	return bar(page).locator('.header-app-menu__link').evaluateAll(
		(links) => links.map((link) => link.getAttribute('aria-label') ?? ''),
	)
}

/** The computed opacity of the name under the first icon of the bar. */
async function labelOpacity(page: Page): Promise<string> {
	return bar(page).locator('.header-app-menu__label').first().evaluate((label) => getComputedStyle(label).opacity)
}

function saved(page: Page, path: string, method = 'PUT') {
	return page.waitForResponse((response) => response.url().includes(`/${API}${path}`)
		&& response.request().method() === method && response.ok())
}

test.beforeEach(resetAll)
test.afterAll(resetAll)

test('the classic menu replaces the hamburger menu', async ({ page }) => {
	await login(page, USER)

	const files = bar(page).getByRole('link', { name: 'Files', exact: true })
	await expect(files).toBeVisible()
	await expect(page.locator('#header .app-menu')).toBeHidden()

	await files.click()
	await expect(page).toHaveURL(/apps\/files/)
	await expect(bar(page).getByRole('link', { name: 'Files', exact: true })).toHaveAttribute('aria-current', 'page')
})

test('apps that do not fit go into the overflow menu', async ({ page }) => {
	await page.setViewportSize({ width: 1400, height: 700 })
	await login(page, USER)
	const all = await barNames(page)

	await page.setViewportSize({ width: 520, height: 700 })
	await expect.poll(async () => (await barNames(page)).length).toBeLessThan(all.length)
	const shown = await barNames(page)

	await page.getByRole('button', { name: 'More apps' }).click()
	const menu = page.getByRole('menu', { name: 'More apps' })
	await expect(menu).toBeVisible()
	for (const name of all.filter((app) => !shown.includes(app))) {
		await expect(menu.getByRole('menuitem', { name, exact: true })).toBeVisible()
	}
	await expect(menu.getByRole('menuitemcheckbox', { name: 'Allow order modification' })).toBeVisible()

	await page.keyboard.press('Escape')
	await expect(menu).toBeHidden()

	await page.setViewportSize({ width: 1400, height: 700 })
	await expect.poll(() => barNames(page)).toEqual(all)
})

test('icons can be reordered with the keyboard, and the order is saved', async ({ page }) => {
	await page.setViewportSize({ width: 1400, height: 700 })
	await login(page, USER)
	const before = await barNames(page)
	const index = before.indexOf('Activity')
	expect(index).toBeGreaterThan(1)

	await page.getByRole('button', { name: 'More apps' }).click()
	await page.getByRole('menuitemcheckbox', { name: 'Allow order modification' }).click()
	await expect(page.getByRole('menuitemcheckbox', { name: 'Allow order modification' })).toHaveAttribute('aria-checked', 'true')

	await bar(page).getByRole('link', { name: 'Activity' }).focus()
	const request = saved(page, '/order')
	await page.keyboard.press('Alt+ArrowLeft')
	await request

	await page.reload()
	const after = await barNames(page)
	expect(after.indexOf('Activity')).toBe(index - 1)

	// "Use admin order" in the menu brings Nextcloud's order back.
	await page.getByRole('button', { name: 'More apps' }).click()
	const reset = saved(page, '/order', 'DELETE')
	await page.getByRole('menuitem', { name: 'Use admin order' }).click()
	await reset
	expect(await barNames(page)).toEqual(before)
})

test('an app kept in the overflow menu leaves the bar', async ({ page }) => {
	await login(page, USER)
	await page.goto('settings/user/theming')

	const photos = page.locator('.header-app-menu-settings__item', { hasText: 'Photos' })
	await photos.locator('label', { hasText: 'Hide in overflow' }).click()
	const order = saved(page, '/order')
	const overflow = saved(page, '/overflow')
	await page.getByRole('button', { name: 'Save', exact: true }).click()
	await Promise.all([order, overflow])
	await expect(page.locator('#header-app-menu-status')).toContainText('Saved')

	await page.goto('apps/dashboard/')
	expect(await barNames(page)).not.toContain('Photos')
	await page.getByRole('button', { name: 'More apps' }).click()
	await expect(page.getByRole('group', { name: 'Hidden in overflow' }).getByRole('menuitem', { name: 'Photos' })).toBeVisible()
})

test('a user can switch to the hamburger menu', async ({ page }) => {
	await login(page, USER)
	await page.goto('settings/user/theming')

	const nextcloudBlock = page.locator('#settings-personal-theming .settings-section:has([data-test-id="btn-apporder-reset"])')
	await expect(nextcloudBlock).toBeHidden()
	await expect(page.locator('#header-app-menu-menu-classic')).toBeChecked()
	await expect(page.locator('#header-app-menu-menu-default-hint')).toHaveText('The default applies.')

	const request = saved(page, '/menu')
	await page.locator('label[for="header-app-menu-menu-hamburger"]').click()
	await request
	await expect(page.locator('#header-app-menu-menu-hamburger')).toBeChecked()
	await expect(page.locator('#header-app-menu-menu-status')).toHaveText('Reload the page to apply this.')
	await expect(page.locator('#header-app-menu-menu-default-hint')).toHaveText('The default is the classic menu.')
	await expect(page.locator('#header-app-menu-order')).toHaveAttribute('aria-disabled', 'true')
	await expect(page.locator('#header-app-menu-labels')).toBeDisabled()
	await expect(nextcloudBlock).toBeVisible()

	await page.goto('apps/dashboard/')
	await expect(page.locator('#header .header-app-menu')).toHaveCount(0)
	await expect(page.locator('#header .app-menu')).toBeVisible()
})

test('the admin decides which menu users get until they choose', async ({ page, browser }) => {
	await login(page, ADMIN)
	await page.goto('settings/admin/header_app_menu')
	const request = saved(page, '/admin/menu')
	await page.locator('label[for="header-app-menu-default-hamburger"]').click()
	await request
	await expect(page.locator('#header-app-menu-default-menu-status')).toContainText('hamburger menu')

	const userContext = await browser.newContext()
	const userPage = await userContext.newPage()
	await login(userPage, USER)
	await expect(userPage.locator('#header .header-app-menu')).toHaveCount(0)
	await expect(userPage.locator('#header .app-menu')).toBeVisible()

	// The personal choice starts at the admin default ...
	await userPage.goto('settings/user/theming')
	const useDefault = userPage.locator('#header-app-menu-menu-follow-default')
	await expect(userPage.locator('#header-app-menu-menu-hamburger')).toBeChecked()
	await expect(userPage.locator('#header-app-menu-menu-default-hint')).toHaveText('The default applies.')
	await expect(useDefault).toBeHidden()

	// ... and the user's own choice wins over it.
	const choice = saved(userPage, '/menu')
	await userPage.locator('label[for="header-app-menu-menu-classic"]').click()
	await choice
	await expect(userPage.locator('#header-app-menu-menu-classic')).toBeChecked()
	await expect(userPage.locator('#header-app-menu-menu-default-hint')).toHaveText('The default is the hamburger menu.')
	await expect(useDefault).toHaveText('Use default')
	await userPage.goto('apps/dashboard/')
	await expect(bar(userPage).getByRole('link', { name: 'Files', exact: true })).toBeVisible()

	// Forgetting the choice follows the admin again.
	await userPage.goto('settings/user/theming')
	const forget = saved(userPage, '/menu')
	await useDefault.click()
	await forget
	await expect(userPage.locator('#header-app-menu-menu-hamburger')).toBeChecked()
	await expect(useDefault).toBeHidden()
	await expect(userPage.locator('#header-app-menu-menu-hamburger')).toBeFocused()
	await userContext.close()

	// Back to the classic menu for everyone without a choice.
	const back = saved(page, '/admin/menu')
	await page.locator('label[for="header-app-menu-default-classic"]').click()
	await back
	await expect(page.locator('#header-app-menu-default-menu-status')).toContainText('classic menu')
})

test('app names show on hover, or always when the user chooses so', async ({ page }) => {
	await page.setViewportSize({ width: 1400, height: 700 })
	await login(page, USER)
	await page.mouse.move(700, 600)
	await expect(bar(page)).not.toHaveClass(/header-app-menu--labels/)
	await expect.poll(() => labelOpacity(page)).toBe('0')
	await bar(page).locator('.header-app-menu__list').hover()
	await expect.poll(() => labelOpacity(page)).toBe('1')

	await page.goto('settings/user/theming')
	const useDefault = page.locator('#header-app-menu-labels-follow-default')
	await expect(page.locator('#header-app-menu-labels')).not.toBeChecked()
	await expect(page.locator('#header-app-menu-labels-default-hint')).toHaveText('The default applies.')
	await expect(useDefault).toBeHidden()
	const request = saved(page, '/menu')
	await page.locator('label[for="header-app-menu-labels"]').click()
	await request
	await expect(page.locator('#header-app-menu-labels')).toBeChecked()
	await expect(page.locator('#header-app-menu-classic-status')).toHaveText('Reload the page to apply this.')
	await expect(page.locator('#header-app-menu-labels-default-hint')).toHaveText('By default, app names are only shown on hover.')
	await expect(useDefault).toBeVisible()

	await page.goto('apps/dashboard/')
	await page.mouse.move(700, 600)
	await expect(bar(page)).toHaveClass(/header-app-menu--labels/)
	await expect.poll(() => labelOpacity(page)).toBe('1')

	// "Use default" goes back to names on hover.
	await page.goto('settings/user/theming')
	const forget = saved(page, '/menu')
	await useDefault.click()
	await forget
	await expect(page.locator('#header-app-menu-labels')).not.toBeChecked()
	await expect(useDefault).toBeHidden()
	await page.goto('apps/dashboard/')
	await page.mouse.move(700, 600)
	await expect.poll(() => labelOpacity(page)).toBe('0')
})

test('the admin decides whether app names always show', async ({ page, browser }) => {
	await login(page, ADMIN)
	await page.goto('settings/admin/header_app_menu')
	await expect(page.locator('#header-app-menu-default-labels-hover')).toBeChecked()
	const request = saved(page, '/admin/labels')
	await page.locator('label[for="header-app-menu-default-labels-always"]').click()
	await request
	await expect(page.locator('#header-app-menu-default-labels-status')).toHaveText('Users without their own choice now always see the app names.')

	const userContext = await browser.newContext()
	const userPage = await userContext.newPage()
	await login(userPage, USER)
	await userPage.mouse.move(700, 600)
	await expect(bar(userPage)).toHaveClass(/header-app-menu--labels/)
	await expect.poll(() => labelOpacity(userPage)).toBe('1')
	await userPage.goto('settings/user/theming')
	await expect(userPage.locator('#header-app-menu-labels')).toBeChecked()
	await expect(userPage.locator('#header-app-menu-labels-default-hint')).toHaveText('The default applies.')
	await userContext.close()

	await page.reload()
	await expect(page.locator('#header-app-menu-default-labels-always')).toBeChecked()
	const back = saved(page, '/admin/labels')
	await page.locator('label[for="header-app-menu-default-labels-hover"]').click()
	await back
	await expect(page.locator('#header-app-menu-default-labels-status')).toHaveText('Users without their own choice now see the app names only on hover.')
})

test('the overflow menu has no app store entry', async ({ page }) => {
	await login(page, ADMIN)
	await page.getByRole('button', { name: 'More apps' }).click()
	const menu = page.getByRole('menu', { name: 'More apps' })
	await expect(menu).toBeVisible()
	await expect(menu.getByRole('menuitem', { name: 'More apps' })).toHaveCount(0)
	await expect(menu.getByRole('menuitem', { name: 'App store' })).toHaveCount(0)
	await expect(menu.locator('a[href$="/settings/apps"], a[href^="https://apps.nextcloud.com"]')).toHaveCount(0)

	await page.goto('settings/user/theming')
	await expect(page.locator('#header-app-menu-personal')).toBeVisible()
	await expect(page.getByText('app store', { exact: false })).toHaveCount(0)
})

test('the admin order applies to users without their own order', async ({ page, browser }) => {
	await page.setViewportSize({ width: 1400, height: 900 })
	await login(page, ADMIN)
	await page.goto('settings/admin/header_app_menu')
	await page.getByRole('button', { name: 'Move Activity up' }).click()
	const order = saved(page, '/admin/order')
	await page.getByRole('button', { name: 'Save', exact: true }).click()
	await order
	await expect(page.locator('#header-app-menu-status')).toHaveText('Saved')
	const adminOrder = await page.locator('.header-app-menu-settings__item').evaluateAll(
		(items) => items.map((item) => item.querySelector('.header-app-menu-settings__name')?.textContent ?? ''),
	)

	const userContext = await browser.newContext({ viewport: { width: 1400, height: 900 } })
	const userPage = await userContext.newPage()
	await login(userPage, USER)
	expect(await barNames(userPage)).toEqual(adminOrder)
	await userPage.goto('settings/user/theming')
	await expect(userPage.getByRole('button', { name: 'Use admin order' })).toBeDisabled()
	await userContext.close()
})

test('the overflow button can be hidden', async ({ page }) => {
	await login(page, USER)
	await page.goto('settings/user/theming')
	const request = saved(page, '/menu')
	await page.locator('label[for="header-app-menu-hide-overflow"]').click()
	await request

	await page.goto('apps/dashboard/')
	await expect(bar(page).getByRole('link', { name: 'Files', exact: true })).toBeVisible()
	await expect(page.getByRole('button', { name: 'More apps' })).toBeHidden()
})

test('German translation', async ({ page }) => {
	await setLanguage(USER, 'de')
	try {
		await login(page, USER)
		await expect(page.getByRole('button', { name: 'Weitere Apps' })).toBeVisible()
		await page.getByRole('button', { name: 'Weitere Apps' }).click()
		await expect(page.getByRole('menuitemcheckbox', { name: 'Reihenfolge ändern' })).toBeVisible()

		await page.goto('settings/user/theming')
		await expect(page.getByRole('heading', { name: 'Einstellungen der Navigationsleiste' })).toBeVisible()
		await expect(page.getByRole('radio', { name: 'Klassisches Menü (App-Symbole in der Kopfzeile)' })).toBeChecked()
		await expect(page.getByRole('radio', { name: 'Hamburger-Menü (App-Menü von Nextcloud)' })).not.toBeChecked()
		await expect(page.getByRole('heading', { name: 'Klassisches Menü', exact: true })).toBeVisible()
		await expect(page.getByRole('checkbox', { name: 'App-Namen immer anzeigen' })).not.toBeChecked()
		await expect(page.locator('#header-app-menu-labels-default-hint')).toHaveText('Es gilt der Standard.')
		await expect(page.getByRole('button', { name: 'Admin-Reihenfolge verwenden' })).toBeVisible()

		const request = saved(page, '/menu')
		await page.getByText('App-Namen immer anzeigen').click()
		await request
		await expect(page.getByRole('button', { name: 'Standard verwenden' })).toBeVisible()
		await expect(page.locator('#header-app-menu-labels-default-hint')).toHaveText('Standardmässig erscheinen die App-Namen nur beim Darüberfahren.')
	} finally {
		await setLanguage(USER, 'en')
	}
})

test('no errors from this app in the browser console', async ({ page }) => {
	// Only this app's errors: other apps (e.g. Text in Files) may log their own.
	const errors: string[] = []
	page.on('pageerror', (error) => {
		if (/header_app_menu/.test(String(error.stack))) {
			errors.push(error.message)
		}
	})
	page.on('console', (message) => {
		if (message.type() === 'error' && /header_app_menu|header-app-menu/.test(message.text() + message.location().url)) {
			errors.push(message.text())
		}
	})
	await login(page, ADMIN)
	for (const path of ['apps/dashboard/', 'apps/files/', 'settings/user/theming', 'settings/admin/header_app_menu']) {
		await page.goto(path)
		await page.waitForLoadState('networkidle')
	}
	expect(errors).toEqual([])
})

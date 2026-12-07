<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Settings;

use OCA\HeaderAppMenu\AppInfo\Application;
use OCA\HeaderAppMenu\Service\MenuSettings;
use OCA\HeaderAppMenu\Service\NavigationEntries;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Services\IInitialState;
use OCP\IUser;
use OCP\IUserSession;
use OCP\Settings\ISettings;
use OCP\Util;

/**
 * Personal > Appearance and accessibility: the user's own menu, app names, order and
 * overflow apps.
 */
class PersonalSettings implements ISettings {
	public function __construct(
		private IInitialState $initialState,
		private IUserSession $userSession,
		private MenuSettings $settings,
		private NavigationEntries $navigationEntries,
	) {
	}

	public function getForm(): TemplateResponse {
		$user = $this->userSession->getUser();
		$values = $user instanceof IUser ? $this->settings->forUser($user->getUID()) : null;

		$this->initialState->provideInitialState('entries', $this->navigationEntries->apps());
		$this->initialState->provideInitialState('settings', $values ?? []);

		Util::addStyle(Application::APP_ID, Application::APP_ID . '-settings');
		Util::addScript(Application::APP_ID, Application::APP_ID . '-settings');

		return new TemplateResponse(Application::APP_ID, 'settings/personal', [
			'settings' => $values,
		], TemplateResponse::RENDER_AS_BLANK);
	}

	public function getSection(): string {
		// "Appearance and accessibility", where Nextcloud keeps its own navigation bar settings.
		return 'theming';
	}

	public function getPriority(): int {
		// Theming's own form has priority 40; this one follows it.
		return 41;
	}
}

<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Settings;

use OCA\HeaderAppMenu\AppInfo\Application;
use OCA\HeaderAppMenu\Service\AppName;
use OCA\HeaderAppMenu\Service\MenuSettings;
use OCA\HeaderAppMenu\Service\NavigationEntries;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Services\IInitialState;
use OCP\Settings\ISettings;
use OCP\Util;

/**
 * Administration > Header app menu: which menu users get by default, whether the
 * classic menu always shows app names, and the default icon order and overflow apps.
 */
class AdminSettings implements ISettings {
	public function __construct(
		private IInitialState $initialState,
		private AppName $appName,
		private MenuSettings $settings,
		private NavigationEntries $navigationEntries,
	) {
	}

	public function getForm(): TemplateResponse {
		$this->initialState->provideInitialState('entries', $this->navigationEntries->apps());
		$this->initialState->provideInitialState('settings', $this->settings->forAdmin());

		Util::addStyle(Application::APP_ID, Application::APP_ID . '-settings');
		Util::addScript(Application::APP_ID, Application::APP_ID . '-settings');

		return new TemplateResponse(Application::APP_ID, 'settings/admin', [
			'appName' => $this->appName->get(),
			'defaultUseOriginalMenu' => $this->settings->getDefaultUseOriginalMenu(),
			'defaultAlwaysShowLabels' => $this->settings->getDefaultAlwaysShowLabels(),
		], TemplateResponse::RENDER_AS_BLANK);
	}

	public function getSection(): string {
		return Application::APP_ID;
	}

	public function getPriority(): int {
		return 50;
	}
}

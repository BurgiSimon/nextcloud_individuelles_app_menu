<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Service;

use OCA\HeaderAppMenu\AppInfo\Application;
use OCP\App\IAppManager;
use OCP\IL10N;

/**
 * The app's name as appinfo/info.xml gives it in the user's language, the same name
 * the apps management shows. The AIO edition (make appstore EDITION=aio) changes it
 * only there, so Administration follows without a code change.
 */
class AppName {
	public function __construct(
		private IAppManager $appManager,
		private IL10N $l,
	) {
	}

	public function get(): string {
		$info = $this->appManager->getAppInfo(Application::APP_ID, false, $this->l->getLanguageCode());
		$name = $info['name'] ?? null;
		if (is_string($name) && trim($name) !== '') {
			return trim($name);
		}
		return $this->l->t('Header app menu');
	}
}

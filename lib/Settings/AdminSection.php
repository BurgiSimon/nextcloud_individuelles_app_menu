<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Settings;

use OCA\HeaderAppMenu\AppInfo\Application;
use OCA\HeaderAppMenu\Service\AppName;
use OCP\IURLGenerator;
use OCP\Settings\IIconSection;

class AdminSection implements IIconSection {
	public function __construct(
		private AppName $appName,
		private IURLGenerator $urlGenerator,
	) {
	}

	public function getID(): string {
		return Application::APP_ID;
	}

	public function getName(): string {
		// From info.xml, so the AIO edition reads "App-Menü AIO" here too.
		return $this->appName->get();
	}

	public function getPriority(): int {
		return 80;
	}

	public function getIcon(): string {
		// Black monochrome: the settings navigation inverts it in dark mode.
		return $this->urlGenerator->imagePath(Application::APP_ID, 'app-dark.svg');
	}
}

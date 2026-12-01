<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Settings;

use OCA\HeaderAppMenu\AppInfo\Application;
use OCP\IL10N;
use OCP\IURLGenerator;
use OCP\Settings\IIconSection;

class AdminSection implements IIconSection {
	public function __construct(
		private IL10N $l,
		private IURLGenerator $urlGenerator,
	) {
	}

	public function getID(): string {
		return Application::APP_ID;
	}

	public function getName(): string {
		return $this->l->t('Header app menu');
	}

	public function getPriority(): int {
		return 80;
	}

	public function getIcon(): string {
		// Black monochrome: the settings navigation inverts it in dark mode.
		return $this->urlGenerator->imagePath(Application::APP_ID, 'app-dark.svg');
	}
}

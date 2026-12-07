<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Migration;

use OCA\HeaderAppMenu\AppInfo\Application;
use OCP\Config\IUserConfig;
use OCP\Migration\IOutput;
use OCP\Migration\IRepairStep;
use Psr\Log\LoggerInterface;

/**
 * Since 1.1.0 the classic menu never shows the app store entry ("More apps" for
 * administrators, "App store" for others), so the personal switch that hid it is gone.
 * This removes its stored values. Runs after every install and upgrade; once the
 * values are gone it changes nothing.
 */
class RemoveAppStoreEntrySetting implements IRepairStep {
	public const KEY = 'hide_utility_entry';

	public function __construct(
		private IUserConfig $userConfig,
		private LoggerInterface $logger,
	) {
	}

	public function getName(): string {
		return 'Remove the setting for the app store entry of the header app menu';
	}

	public function run(IOutput $output): void {
		try {
			$this->userConfig->deleteKey(Application::APP_ID, self::KEY);
		} catch (\Throwable $e) {
			$this->logger->warning('Could not remove ' . Application::APP_ID . '/' . self::KEY, ['exception' => $e]);
		}
	}
}

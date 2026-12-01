<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Service;

use OCA\HeaderAppMenu\AppInfo\Application;
use OCP\Config\IUserConfig;
use OCP\IAppConfig;
use Psr\Log\LoggerInterface;

/**
 * Copies the settings of the "Better app menu" app (better_app_menu), which stores the
 * same values under the same keys, so switching apps keeps every order and choice.
 *
 * Values that already exist here are kept unless $overwrite is set. The source app's
 * values are only read, never changed, and the source app does not need to be enabled.
 */
class BetterAppMenuImporter {
	public const SOURCE_APP = 'better_app_menu';

	/** user config key => true for booleans, false for JSON lists */
	private const USER_KEYS = [
		MenuSettings::ORDER => false,
		MenuSettings::OVERFLOW => false,
		MenuSettings::USE_ORIGINAL_MENU => true,
		MenuSettings::HIDE_OVERFLOW_BUTTON => true,
		MenuSettings::HIDE_UTILITY_ENTRY => true,
	];

	/** app config key => key in the source app */
	private const APP_KEYS = [
		MenuSettings::DEFAULT_ORDER => 'default_order',
		MenuSettings::DEFAULT_OVERFLOW => 'default_overflow',
	];

	public function __construct(
		private IAppConfig $appConfig,
		private IUserConfig $userConfig,
		private OrderList $orderList,
		private LoggerInterface $logger,
	) {
	}

	/**
	 * @return array{appValues: int, userValues: int, users: int}
	 */
	public function import(bool $overwrite = false): array {
		$appValues = 0;
		foreach (self::APP_KEYS as $targetKey => $sourceKey) {
			try {
				if (!$this->appConfig->hasKey(self::SOURCE_APP, $sourceKey)) {
					continue;
				}
				if (!$overwrite && $this->appConfig->hasKey(Application::APP_ID, $targetKey)) {
					continue;
				}
				$ids = $this->orderList->decode($this->appConfig->getValueString(self::SOURCE_APP, $sourceKey, ''));
				if ($ids === []) {
					continue;
				}
				$this->appConfig->setValueString(Application::APP_ID, $targetKey, $this->orderList->encode($ids));
				$appValues++;
			} catch (\Throwable $e) {
				$this->logger->warning('Could not import ' . self::SOURCE_APP . '/' . $sourceKey, ['exception' => $e]);
			}
		}

		$userValues = 0;
		$users = [];
		foreach (self::USER_KEYS as $key => $isBool) {
			try {
				$values = $this->userConfig->getValuesByUsers(self::SOURCE_APP, $key);
			} catch (\Throwable $e) {
				$this->logger->warning('Could not read ' . self::SOURCE_APP . '/' . $key, ['exception' => $e]);
				continue;
			}
			foreach ($values as $userId => $value) {
				/** @psalm-suppress RedundantCastGivenDocblockType PHP turns numeric user ids into int keys */
				$userId = (string)$userId;
				try {
					if (!$overwrite && $this->userConfig->hasKey($userId, Application::APP_ID, $key)) {
						continue;
					}
					if ($isBool) {
						$this->userConfig->setValueBool($userId, Application::APP_ID, $key, $this->toBool($value));
					} else {
						$ids = $this->orderList->decode(is_string($value) ? $value : '');
						// An empty personal order means "follow the admin"; an empty overflow list is a real choice.
						if ($ids === [] && $key === MenuSettings::ORDER) {
							continue;
						}
						$this->userConfig->setValueString($userId, Application::APP_ID, $key, $this->orderList->encode($ids));
					}
					$userValues++;
					$users[$userId] = true;
				} catch (\Throwable $e) {
					$this->logger->warning('Could not import ' . self::SOURCE_APP . '/' . $key . ' for ' . $userId, ['exception' => $e]);
				}
			}
		}

		return ['appValues' => $appValues, 'userValues' => $userValues, 'users' => count($users)];
	}

	private function toBool(mixed $value): bool {
		if (is_bool($value)) {
			return $value;
		}
		return in_array(is_string($value) ? strtolower($value) : $value, [1, '1', 'true', 'yes', 'on'], true);
	}
}

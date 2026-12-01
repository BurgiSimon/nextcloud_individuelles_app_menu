<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Service;

use OCA\HeaderAppMenu\AppInfo\Application;
use OCP\Config\IUserConfig;
use OCP\IAppConfig;

/**
 * Every stored value of the app, and the rules that combine admin defaults with
 * personal choices. Controllers, settings forms and the header listener all go
 * through here, so the rules live in one place.
 *
 * Admin defaults (app config):
 *   default_order              JSON list of entry ids; missing = Nextcloud order
 *   default_overflow           JSON list of entry ids kept in the overflow menu
 *   default_use_original_menu  bool; true = users get Nextcloud's own menu by default
 *
 * Personal values (user config), each missing until the user chooses:
 *   order                      JSON list; missing = follow default_order
 *   overflow                   JSON list, may be "[]"; missing = follow default_overflow
 *   use_original_menu          bool; missing = follow default_use_original_menu
 *   hide_overflow_button       bool
 *   hide_utility_entry         bool
 */
class MenuSettings {
	public const DEFAULT_ORDER = 'default_order';
	public const DEFAULT_OVERFLOW = 'default_overflow';
	public const DEFAULT_USE_ORIGINAL_MENU = 'default_use_original_menu';
	public const ORDER = 'order';
	public const OVERFLOW = 'overflow';
	public const USE_ORIGINAL_MENU = 'use_original_menu';
	public const HIDE_OVERFLOW_BUTTON = 'hide_overflow_button';
	public const HIDE_UTILITY_ENTRY = 'hide_utility_entry';

	public function __construct(
		private IAppConfig $appConfig,
		private IUserConfig $userConfig,
		private OrderList $orderList,
	) {
	}

	// Admin defaults

	/** @return list<string> */
	public function getDefaultOrder(): array {
		return $this->orderList->decode($this->appConfig->getValueString(Application::APP_ID, self::DEFAULT_ORDER, ''));
	}

	/**
	 * An empty list removes the key: there is no further default to fall back to.
	 *
	 * @param list<string> $ids
	 */
	public function setDefaultOrder(array $ids): void {
		$this->setAppList(self::DEFAULT_ORDER, $ids);
	}

	/** @return list<string> */
	public function getDefaultOverflow(): array {
		return $this->orderList->decode($this->appConfig->getValueString(Application::APP_ID, self::DEFAULT_OVERFLOW, ''));
	}

	/** @param list<string> $ids */
	public function setDefaultOverflow(array $ids): void {
		$this->setAppList(self::DEFAULT_OVERFLOW, $ids);
	}

	public function getDefaultUseOriginalMenu(): bool {
		return $this->appConfig->getValueBool(Application::APP_ID, self::DEFAULT_USE_ORIGINAL_MENU, false);
	}

	public function setDefaultUseOriginalMenu(bool $value): void {
		$this->appConfig->setValueBool(Application::APP_ID, self::DEFAULT_USE_ORIGINAL_MENU, $value);
	}

	// Personal values

	/** @return list<string> */
	public function getUserOrder(string $userId): array {
		return $this->orderList->decode($this->userConfig->getValueString($userId, Application::APP_ID, self::ORDER, ''));
	}

	/**
	 * An empty list removes the key, so the admin default applies again.
	 *
	 * @param list<string> $ids
	 */
	public function setUserOrder(string $userId, array $ids): void {
		if ($ids === []) {
			$this->userConfig->deleteUserConfig($userId, Application::APP_ID, self::ORDER);
			return;
		}
		$this->userConfig->setValueString($userId, Application::APP_ID, self::ORDER, $this->orderList->encode($ids));
	}

	/**
	 * @return list<string>|null null while the user follows the admin default
	 */
	public function getUserOverflow(string $userId): ?array {
		if (!$this->userConfig->hasKey($userId, Application::APP_ID, self::OVERFLOW)) {
			return null;
		}
		return $this->orderList->decode($this->userConfig->getValueString($userId, Application::APP_ID, self::OVERFLOW, ''));
	}

	/**
	 * An empty list is stored: it means "keep nothing in the overflow menu", even when
	 * the admin default keeps apps there. null removes the key.
	 *
	 * @param list<string>|null $ids
	 */
	public function setUserOverflow(string $userId, ?array $ids): void {
		if ($ids === null) {
			$this->userConfig->deleteUserConfig($userId, Application::APP_ID, self::OVERFLOW);
			return;
		}
		$this->userConfig->setValueString($userId, Application::APP_ID, self::OVERFLOW, $this->orderList->encode($ids));
	}

	/** @return list<string> */
	public function getEffectiveOverflow(string $userId): array {
		return $this->getUserOverflow($userId) ?? $this->getDefaultOverflow();
	}

	/**
	 * The user's own choice, or the admin default while they have not made one.
	 */
	public function getUseOriginalMenu(string $userId): bool {
		if ($this->hasUserMenuChoice($userId)) {
			return $this->userConfig->getValueBool($userId, Application::APP_ID, self::USE_ORIGINAL_MENU, false);
		}
		return $this->getDefaultUseOriginalMenu();
	}

	public function hasUserMenuChoice(string $userId): bool {
		return $this->userConfig->hasKey($userId, Application::APP_ID, self::USE_ORIGINAL_MENU);
	}

	/**
	 * @param bool|null $value null forgets the choice, so the admin default applies again
	 */
	public function setUseOriginalMenu(string $userId, ?bool $value): void {
		if ($value === null) {
			$this->userConfig->deleteUserConfig($userId, Application::APP_ID, self::USE_ORIGINAL_MENU);
			return;
		}
		$this->userConfig->setValueBool($userId, Application::APP_ID, self::USE_ORIGINAL_MENU, $value);
	}

	public function getHideOverflowButton(string $userId): bool {
		return $this->userConfig->getValueBool($userId, Application::APP_ID, self::HIDE_OVERFLOW_BUTTON, false);
	}

	public function setHideOverflowButton(string $userId, bool $value): void {
		$this->userConfig->setValueBool($userId, Application::APP_ID, self::HIDE_OVERFLOW_BUTTON, $value);
	}

	public function getHideUtilityEntry(string $userId): bool {
		return $this->userConfig->getValueBool($userId, Application::APP_ID, self::HIDE_UTILITY_ENTRY, false);
	}

	public function setHideUtilityEntry(string $userId, bool $value): void {
		$this->userConfig->setValueBool($userId, Application::APP_ID, self::HIDE_UTILITY_ENTRY, $value);
	}

	/**
	 * Everything the header and the personal form need, in one shape.
	 *
	 * @return array{
	 *     userOrder: list<string>,
	 *     defaultOrder: list<string>,
	 *     userOverflow: list<string>|null,
	 *     defaultOverflow: list<string>,
	 *     useOriginalMenu: bool,
	 *     defaultUseOriginalMenu: bool,
	 *     hasMenuChoice: bool,
	 *     hideOverflowButton: bool,
	 *     hideUtilityEntry: bool,
	 * }
	 */
	public function forUser(string $userId): array {
		return [
			'userOrder' => $this->getUserOrder($userId),
			'defaultOrder' => $this->getDefaultOrder(),
			'userOverflow' => $this->getUserOverflow($userId),
			'defaultOverflow' => $this->getDefaultOverflow(),
			'useOriginalMenu' => $this->getUseOriginalMenu($userId),
			'defaultUseOriginalMenu' => $this->getDefaultUseOriginalMenu(),
			'hasMenuChoice' => $this->hasUserMenuChoice($userId),
			'hideOverflowButton' => $this->getHideOverflowButton($userId),
			'hideUtilityEntry' => $this->getHideUtilityEntry($userId),
		];
	}

	/**
	 * @return array{defaultOrder: list<string>, defaultOverflow: list<string>, defaultUseOriginalMenu: bool}
	 */
	public function forAdmin(): array {
		return [
			'defaultOrder' => $this->getDefaultOrder(),
			'defaultOverflow' => $this->getDefaultOverflow(),
			'defaultUseOriginalMenu' => $this->getDefaultUseOriginalMenu(),
		];
	}

	/** @param list<string> $ids */
	private function setAppList(string $key, array $ids): void {
		if ($ids === []) {
			$this->appConfig->deleteKey(Application::APP_ID, $key);
			return;
		}
		$this->appConfig->setValueString(Application::APP_ID, $key, $this->orderList->encode($ids));
	}
}

<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Tests\Unit\Service;

use OCA\HeaderAppMenu\Service\MenuSettings;
use OCA\HeaderAppMenu\Service\OrderList;
use OCP\Config\IUserConfig;
use OCP\IAppConfig;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

/**
 * The rules that combine admin defaults and personal choices, against an in-memory store.
 */
class MenuSettingsTest extends TestCase {
	/** @var array<string, mixed> */
	private array $app = [];
	/** @var array<string, array<string, mixed>> */
	private array $users = [];
	private MenuSettings $settings;

	protected function setUp(): void {
		/** @var IAppConfig&MockObject $appConfig */
		$appConfig = $this->createMock(IAppConfig::class);
		$appConfig->method('getValueString')->willReturnCallback(fn ($app, $key, $default = '') => $this->app[$key] ?? $default);
		$appConfig->method('getValueBool')->willReturnCallback(fn ($app, $key, $default = false) => $this->app[$key] ?? $default);
		$appConfig->method('setValueString')->willReturnCallback(function ($app, $key, $value) {
			$this->app[$key] = $value;
			return true;
		});
		$appConfig->method('setValueBool')->willReturnCallback(function ($app, $key, $value) {
			$this->app[$key] = $value;
			return true;
		});
		$appConfig->method('deleteKey')->willReturnCallback(function ($app, $key): void {
			unset($this->app[$key]);
		});

		/** @var IUserConfig&MockObject $userConfig */
		$userConfig = $this->createMock(IUserConfig::class);
		$userConfig->method('hasKey')->willReturnCallback(fn ($user, $app, $key) => array_key_exists($key, $this->users[$user] ?? []));
		$userConfig->method('getValueString')->willReturnCallback(fn ($user, $app, $key, $default = '') => $this->users[$user][$key] ?? $default);
		$userConfig->method('getValueBool')->willReturnCallback(fn ($user, $app, $key, $default = false) => $this->users[$user][$key] ?? $default);
		$userConfig->method('setValueString')->willReturnCallback(function ($user, $app, $key, $value) {
			$this->users[$user][$key] = $value;
			return true;
		});
		$userConfig->method('setValueBool')->willReturnCallback(function ($user, $app, $key, $value) {
			$this->users[$user][$key] = $value;
			return true;
		});
		$userConfig->method('deleteUserConfig')->willReturnCallback(function ($user, $app, $key): void {
			unset($this->users[$user][$key]);
		});

		$this->settings = new MenuSettings($appConfig, $userConfig, new OrderList());
	}

	public function testUserFollowsAdminDefaultMenuUntilChoosing(): void {
		$this->assertFalse($this->settings->getUseOriginalMenu('alice'), 'icon bar is the built-in default');

		$this->settings->setDefaultUseOriginalMenu(true);
		$this->assertTrue($this->settings->getUseOriginalMenu('alice'), 'admin default applies');
		$this->assertFalse($this->settings->hasUserMenuChoice('alice'));

		$this->settings->setUseOriginalMenu('alice', false);
		$this->assertFalse($this->settings->getUseOriginalMenu('alice'), 'own choice wins');
		$this->assertTrue($this->settings->hasUserMenuChoice('alice'));

		$this->settings->setDefaultUseOriginalMenu(false);
		$this->settings->setDefaultUseOriginalMenu(true);
		$this->assertFalse($this->settings->getUseOriginalMenu('alice'), 'later admin changes do not override a choice');

		$this->settings->setUseOriginalMenu('alice', null);
		$this->assertTrue($this->settings->getUseOriginalMenu('alice'), 'forgetting the choice follows the admin again');
	}

	public function testUserFollowsAdminDefaultLabelsUntilChoosing(): void {
		$this->assertFalse($this->settings->getAlwaysShowLabels('alice'), 'names on hover is the built-in default');

		$this->settings->setDefaultAlwaysShowLabels(true);
		$this->assertTrue($this->settings->getAlwaysShowLabels('alice'), 'admin default applies');
		$this->assertFalse($this->settings->hasUserLabelsChoice('alice'));

		$this->settings->setAlwaysShowLabels('alice', false);
		$this->assertFalse($this->settings->getAlwaysShowLabels('alice'), 'own choice wins');
		$this->assertTrue($this->settings->hasUserLabelsChoice('alice'));
		$this->assertFalse($this->settings->hasUserMenuChoice('alice'), 'the menu choice is separate');

		$this->settings->setAlwaysShowLabels('alice', null);
		$this->assertTrue($this->settings->getAlwaysShowLabels('alice'), 'forgetting the choice follows the admin again');
		$this->assertArrayNotHasKey(MenuSettings::ALWAYS_SHOW_LABELS, $this->users['alice']);
	}

	public function testEmptyPersonalOrderFallsBackToAdmin(): void {
		$this->settings->setUserOrder('alice', ['files', 'deck']);
		$this->assertSame(['files', 'deck'], $this->settings->getUserOrder('alice'));
		$this->settings->setUserOrder('alice', []);
		$this->assertArrayNotHasKey(MenuSettings::ORDER, $this->users['alice']);
	}

	public function testEmptyPersonalOverflowIsAChoice(): void {
		$this->settings->setDefaultOverflow(['deck']);
		$this->assertNull($this->settings->getUserOverflow('alice'));
		$this->assertSame(['deck'], $this->settings->getEffectiveOverflow('alice'));

		$this->settings->setUserOverflow('alice', []);
		$this->assertSame([], $this->settings->getUserOverflow('alice'));
		$this->assertSame([], $this->settings->getEffectiveOverflow('alice'));

		$this->settings->setUserOverflow('alice', null);
		$this->assertSame(['deck'], $this->settings->getEffectiveOverflow('alice'));
	}

	public function testEmptyAdminListRemovesTheKey(): void {
		$this->settings->setDefaultOrder(['files']);
		$this->assertSame(['files'], $this->settings->getDefaultOrder());
		$this->settings->setDefaultOrder([]);
		$this->assertArrayNotHasKey(MenuSettings::DEFAULT_ORDER, $this->app);
	}

	public function testForUserShape(): void {
		$this->settings->setDefaultUseOriginalMenu(true);
		$this->settings->setAlwaysShowLabels('bob', true);
		$values = $this->settings->forUser('bob');
		$this->assertSame([
			'userOrder' => [],
			'defaultOrder' => [],
			'userOverflow' => null,
			'defaultOverflow' => [],
			'useOriginalMenu' => true,
			'defaultUseOriginalMenu' => true,
			'hasMenuChoice' => false,
			'alwaysShowLabels' => true,
			'defaultAlwaysShowLabels' => false,
			'hasLabelsChoice' => true,
			'hideOverflowButton' => false,
		], $values);
	}

	public function testForAdminShape(): void {
		$this->settings->setDefaultAlwaysShowLabels(true);
		$this->assertSame([
			'defaultOrder' => [],
			'defaultOverflow' => [],
			'defaultUseOriginalMenu' => false,
			'defaultAlwaysShowLabels' => true,
		], $this->settings->forAdmin());
	}
}

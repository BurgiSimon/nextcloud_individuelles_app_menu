<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Tests\Unit\Service;

use OCA\HeaderAppMenu\Service\BetterAppMenuImporter;
use OCA\HeaderAppMenu\Service\OrderList;
use OCP\Config\IUserConfig;
use OCP\IAppConfig;
use PHPUnit\Framework\TestCase;
use Psr\Log\NullLogger;

class BetterAppMenuImporterTest extends TestCase {
	public function testCopiesAdminAndUserValuesWithoutOverwriting(): void {
		$source = [
			'default_order' => '["files","deck"]',
			'default_overflow' => '["deck"]',
		];
		$app = ['default_overflow' => '["photos"]'];
		$appConfig = $this->createMock(IAppConfig::class);
		$appConfig->method('hasKey')->willReturnCallback(
			fn (string $appId, string $key) => $appId === BetterAppMenuImporter::SOURCE_APP ? isset($source[$key]) : isset($app[$key]),
		);
		$appConfig->method('getValueString')->willReturnCallback(fn ($appId, $key, $default = '') => $source[$key] ?? $default);
		$written = [];
		$appConfig->method('setValueString')->willReturnCallback(function ($appId, $key, $value) use (&$written) {
			$written[$key] = $value;
			return true;
		});

		$sourceUsers = [
			'order' => ['alice' => '["deck","files"]', 'bob' => ''],
			'overflow' => ['alice' => '[]'],
			'use_original_menu' => ['bob' => true],
			'hide_overflow_button' => ['alice' => '1'],
			// No longer a setting here: the app store entry is never shown.
			'hide_utility_entry' => ['bob' => '1'],
		];
		$userConfig = $this->createMock(IUserConfig::class);
		$userConfig->method('getValuesByUsers')->willReturnCallback(fn ($appId, $key) => $sourceUsers[$key] ?? []);
		$userConfig->method('hasKey')->willReturnCallback(fn ($user, $appId, $key) => $user === 'alice' && $key === 'hide_overflow_button');
		$userWrites = [];
		$userConfig->method('setValueString')->willReturnCallback(function ($user, $appId, $key, $value) use (&$userWrites) {
			$userWrites[$user . '/' . $key] = $value;
			return true;
		});
		$userConfig->method('setValueBool')->willReturnCallback(function ($user, $appId, $key, $value) use (&$userWrites) {
			$userWrites[$user . '/' . $key] = $value;
			return true;
		});

		$result = (new BetterAppMenuImporter($appConfig, $userConfig, new OrderList(), new NullLogger()))->import();

		$this->assertSame(['default_order' => '["files","deck"]'], $written, 'existing default_overflow is kept');
		$this->assertSame([
			'alice/order' => '["deck","files"]',
			'alice/overflow' => '[]',
			'bob/use_original_menu' => true,
		], $userWrites, 'empty order skipped, empty overflow kept, existing alice flag kept');
		$this->assertSame(['appValues' => 1, 'userValues' => 3, 'users' => 2], $result);
	}
}

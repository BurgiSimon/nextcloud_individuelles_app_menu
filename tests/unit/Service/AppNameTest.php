<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Tests\Unit\Service;

use OCA\HeaderAppMenu\Service\AppName;
use OCP\App\IAppManager;
use OCP\IL10N;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * The name in Administration comes from info.xml, so the AIO edition shows its own name.
 */
class AppNameTest extends TestCase {
	private function appName(?array $info): AppName {
		$appManager = $this->createMock(IAppManager::class);
		$appManager->expects($this->once())
			->method('getAppInfo')
			->with('header_app_menu', false, 'de_DE')
			->willReturn($info);

		$l = $this->createMock(IL10N::class);
		$l->method('getLanguageCode')->willReturn('de_DE');
		$l->method('t')->willReturnCallback(fn (string $text) => 'translated: ' . $text);

		return new AppName($appManager, $l);
	}

	public function testUsesTheNameFromInfoXmlInTheUsersLanguage(): void {
		$this->assertSame('App-Menü AIO', $this->appName(['id' => 'header_app_menu', 'name' => 'App-Menü AIO'])->get());
	}

	public function testTrimsTheName(): void {
		$this->assertSame('App-Menü AIO', $this->appName(['name' => " App-Menü AIO\n"])->get());
	}

	public static function missingNames(): array {
		return [
			'no app info' => [null],
			'no name' => [['id' => 'header_app_menu']],
			'empty name' => [['name' => '  ']],
			'untranslated list' => [['name' => ['Header app menu']]],
		];
	}

	#[DataProvider('missingNames')]
	public function testFallsBackToTheTranslatedDefaultName(?array $info): void {
		$this->assertSame('translated: Header app menu', $this->appName($info)->get());
	}
}

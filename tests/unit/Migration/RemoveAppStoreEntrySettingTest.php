<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Tests\Unit\Migration;

use OCA\HeaderAppMenu\Migration\RemoveAppStoreEntrySetting;
use OCP\Config\IUserConfig;
use OCP\Migration\IOutput;
use PHPUnit\Framework\TestCase;
use Psr\Log\NullLogger;

class RemoveAppStoreEntrySettingTest extends TestCase {
	public function testRemovesTheValueOfEveryUser(): void {
		$userConfig = $this->createMock(IUserConfig::class);
		$userConfig->expects($this->once())->method('deleteKey')->with('header_app_menu', 'hide_utility_entry');
		(new RemoveAppStoreEntrySetting($userConfig, new NullLogger()))->run($this->createMock(IOutput::class));
	}

	public function testAFailureDoesNotStopTheUpgrade(): void {
		$userConfig = $this->createMock(IUserConfig::class);
		$userConfig->method('deleteKey')->willThrowException(new \RuntimeException('database gone'));
		(new RemoveAppStoreEntrySetting($userConfig, new NullLogger()))->run($this->createMock(IOutput::class));
		$this->addToAssertionCount(1);
	}
}

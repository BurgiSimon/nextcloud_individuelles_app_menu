<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Tests\Unit\Controller;

use OCA\HeaderAppMenu\Controller\MenuController;
use OCA\HeaderAppMenu\Service\MenuSettings;
use OCA\HeaderAppMenu\Service\OrderList;
use OCP\AppFramework\Http;
use OCP\IL10N;
use OCP\IRequest;
use OCP\IUser;
use OCP\IUserSession;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

class MenuControllerTest extends TestCase {
	private IRequest&MockObject $request;
	private MenuSettings&MockObject $settings;
	private IUserSession&MockObject $session;
	private MenuController $controller;

	protected function setUp(): void {
		$this->request = $this->createMock(IRequest::class);
		$this->settings = $this->createMock(MenuSettings::class);
		$this->session = $this->createMock(IUserSession::class);
		$l10n = $this->createMock(IL10N::class);
		$l10n->method('t')->willReturnArgument(0);
		$this->controller = new MenuController($this->request, $this->settings, new OrderList(), $this->session, $l10n);
	}

	private function loginAs(string $uid): void {
		$user = $this->createMock(IUser::class);
		$user->method('getUID')->willReturn($uid);
		$this->session->method('getUser')->willReturn($user);
	}

	public function testOrderMustBeAList(): void {
		$this->loginAs('alice');
		$this->settings->expects($this->never())->method('setUserOrder');
		$this->assertSame(Http::STATUS_BAD_REQUEST, $this->controller->setOrder('files')->getStatus());
	}

	public function testOrderIsSanitizedBeforeStoring(): void {
		$this->loginAs('alice');
		$this->settings->expects($this->once())->method('setUserOrder')->with('alice', ['files', 'deck']);
		$this->settings->method('getUserOrder')->willReturn(['files', 'deck']);
		$response = $this->controller->setOrder(['files', 'files', 3, 'deck']);
		$this->assertSame(['order' => ['files', 'deck']], $response->getData());
	}

	public function testPersonalRoutesNeedAUser(): void {
		$this->session->method('getUser')->willReturn(null);
		$this->assertSame(Http::STATUS_UNAUTHORIZED, $this->controller->setOrder(['files'])->getStatus());
		$this->assertSame(Http::STATUS_UNAUTHORIZED, $this->controller->setMenu()->getStatus());
	}

	public function testDefaultMenuNeedsABoolean(): void {
		$this->settings->expects($this->never())->method('setDefaultUseOriginalMenu');
		$this->assertSame(Http::STATUS_BAD_REQUEST, $this->controller->setDefaultMenu('yes')->getStatus());
		$this->assertSame(Http::STATUS_BAD_REQUEST, $this->controller->setDefaultMenu(null)->getStatus());
	}

	public function testDefaultMenuIsStored(): void {
		$this->settings->expects($this->once())->method('setDefaultUseOriginalMenu')->with(true);
		$this->settings->method('getDefaultUseOriginalMenu')->willReturn(true);
		$this->assertSame(['useOriginalMenu' => true], $this->controller->setDefaultMenu(true)->getData());
	}

	public function testDefaultLabelsNeedABoolean(): void {
		$this->settings->expects($this->never())->method('setDefaultAlwaysShowLabels');
		$this->assertSame(Http::STATUS_BAD_REQUEST, $this->controller->setDefaultLabels('true')->getStatus());
		$this->assertSame(Http::STATUS_BAD_REQUEST, $this->controller->setDefaultLabels(null)->getStatus());
	}

	public function testDefaultLabelsAreStored(): void {
		$this->settings->expects($this->once())->method('setDefaultAlwaysShowLabels')->with(true);
		$this->settings->method('getDefaultAlwaysShowLabels')->willReturn(true);
		$this->assertSame(['alwaysShowLabels' => true], $this->controller->setDefaultLabels(true)->getData());
	}

	public function testMenuFlagsOnlyChangeWhatIsSent(): void {
		$this->loginAs('alice');
		$this->request->method('getParams')->willReturn(['hideOverflowButton' => true, '_route' => 'x']);
		$this->settings->expects($this->once())->method('setHideOverflowButton')->with('alice', true);
		$this->settings->expects($this->never())->method('setUseOriginalMenu');
		$this->settings->expects($this->never())->method('setAlwaysShowLabels');
		$this->assertSame(Http::STATUS_OK, $this->controller->setMenu()->getStatus());
	}

	public function testUseOriginalMenuNullForgetsTheChoice(): void {
		$this->loginAs('alice');
		$this->request->method('getParams')->willReturn(['useOriginalMenu' => null]);
		$this->settings->expects($this->once())->method('setUseOriginalMenu')->with('alice', null);
		$this->assertSame(Http::STATUS_OK, $this->controller->setMenu()->getStatus());
	}

	public function testAlwaysShowLabelsIsStoredAndNullForgetsIt(): void {
		$this->loginAs('alice');
		$this->request->method('getParams')->willReturnOnConsecutiveCalls(['alwaysShowLabels' => true], ['alwaysShowLabels' => null]);
		$this->settings->expects($this->exactly(2))->method('setAlwaysShowLabels')
			->willReturnCallback(function (string $userId, ?bool $value): void {
				static $expected = [true, null];
				$this->assertSame('alice', $userId);
				$this->assertSame(array_shift($expected), $value);
			});
		$this->settings->method('getAlwaysShowLabels')->willReturn(true);
		$this->settings->method('hasUserLabelsChoice')->willReturn(true);
		$response = $this->controller->setMenu();
		$this->assertSame(Http::STATUS_OK, $response->getStatus());
		$this->assertSame(true, $response->getData()['alwaysShowLabels']);
		$this->assertSame(true, $response->getData()['hasLabelsChoice']);
		$this->assertSame(Http::STATUS_OK, $this->controller->setMenu()->getStatus());
	}

	public function testMenuFlagsRejectNonBooleans(): void {
		$this->loginAs('alice');
		$this->request->method('getParams')->willReturn(['alwaysShowLabels' => 'true']);
		$this->settings->expects($this->never())->method('setAlwaysShowLabels');
		$this->assertSame(Http::STATUS_BAD_REQUEST, $this->controller->setMenu()->getStatus());
	}

	public function testHideOverflowButtonCannotBeNull(): void {
		$this->loginAs('alice');
		$this->request->method('getParams')->willReturn(['hideOverflowButton' => null]);
		$this->settings->expects($this->never())->method('setHideOverflowButton');
		$this->assertSame(Http::STATUS_BAD_REQUEST, $this->controller->setMenu()->getStatus());
	}

	public function testMenuNeedsAtLeastOneFlag(): void {
		$this->loginAs('alice');
		$this->request->method('getParams')->willReturn([]);
		$this->assertSame(Http::STATUS_BAD_REQUEST, $this->controller->setMenu()->getStatus());
	}

	public function testTheAppStoreEntrySwitchIsGone(): void {
		$this->loginAs('alice');
		$this->request->method('getParams')->willReturn(['hideUtilityEntry' => true]);
		$this->assertSame(Http::STATUS_BAD_REQUEST, $this->controller->setMenu()->getStatus());
		$this->assertArrayNotHasKey('hideUtilityEntry', $this->controller->setMenu()->getData());
	}
}

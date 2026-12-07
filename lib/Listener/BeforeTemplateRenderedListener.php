<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Listener;

use OCA\HeaderAppMenu\AppInfo\Application;
use OCA\HeaderAppMenu\Service\MenuSettings;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Services\IInitialState;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\IUser;
use OCP\IUserSession;
use OCP\Util;

/**
 * Loads the classic menu (the icon bar) on every logged-in page, unless the user (or,
 * while the user has not chosen, the admin default) wants the hamburger menu, which is
 * Nextcloud's own apps menu.
 *
 * @template-implements IEventListener<Event>
 */
class BeforeTemplateRenderedListener implements IEventListener {
	public function __construct(
		private IUserSession $userSession,
		private IInitialState $initialState,
		private MenuSettings $settings,
	) {
	}

	public function handle(Event $event): void {
		if (!($event instanceof BeforeTemplateRenderedEvent) || !$event->isLoggedIn()) {
			return;
		}
		if ($event->getResponse()->getRenderAs() !== TemplateResponse::RENDER_AS_USER) {
			return;
		}
		$user = $this->userSession->getUser();
		if (!$user instanceof IUser) {
			return;
		}

		$settings = $this->settings->forUser($user->getUID());
		if ($settings['useOriginalMenu']) {
			return;
		}

		$this->initialState->provideInitialState('menu', [
			'userOrder' => $settings['userOrder'],
			'defaultOrder' => $settings['defaultOrder'],
			'userOverflow' => $settings['userOverflow'],
			'defaultOverflow' => $settings['defaultOverflow'],
			'alwaysShowLabels' => $settings['alwaysShowLabels'],
			'hideOverflowButton' => $settings['hideOverflowButton'],
		]);

		Util::addStyle(Application::APP_ID, Application::APP_ID . '-main');
		Util::addScript(Application::APP_ID, Application::APP_ID . '-main');
	}
}

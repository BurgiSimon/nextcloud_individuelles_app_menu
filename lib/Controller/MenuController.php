<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Controller;

use OCA\HeaderAppMenu\AppInfo\Application;
use OCA\HeaderAppMenu\Service\MenuSettings;
use OCA\HeaderAppMenu\Service\OrderList;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\FrontpageRoute;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\OpenAPI;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IL10N;
use OCP\IRequest;
use OCP\IUser;
use OCP\IUserSession;

/**
 * Admin routes carry no #[NoAdminRequired]: deny-by-default makes them admin-only.
 * Personal routes carry it and only ever touch the calling user's values.
 */
#[OpenAPI(scope: OpenAPI::SCOPE_IGNORE)]
class MenuController extends Controller {
	public function __construct(
		IRequest $request,
		private MenuSettings $settings,
		private OrderList $orderList,
		private IUserSession $userSession,
		private IL10N $l10n,
	) {
		parent::__construct(Application::APP_ID, $request);
	}

	// Admin defaults

	#[FrontpageRoute(verb: 'PUT', url: '/api/admin/order')]
	public function setDefaultOrder(mixed $order = null): JSONResponse {
		$ids = $this->orderList->sanitize($order);
		if ($ids === null) {
			return $this->invalid();
		}
		$this->settings->setDefaultOrder($ids);
		return new JSONResponse(['order' => $this->settings->getDefaultOrder()]);
	}

	#[FrontpageRoute(verb: 'DELETE', url: '/api/admin/order')]
	public function resetDefaultOrder(): JSONResponse {
		$this->settings->setDefaultOrder([]);
		return new JSONResponse(['order' => []]);
	}

	#[FrontpageRoute(verb: 'PUT', url: '/api/admin/overflow')]
	public function setDefaultOverflow(mixed $overflow = null): JSONResponse {
		$ids = $this->orderList->sanitize($overflow);
		if ($ids === null) {
			return $this->invalid();
		}
		$this->settings->setDefaultOverflow($ids);
		return new JSONResponse(['overflow' => $this->settings->getDefaultOverflow()]);
	}

	#[FrontpageRoute(verb: 'DELETE', url: '/api/admin/overflow')]
	public function resetDefaultOverflow(): JSONResponse {
		$this->settings->setDefaultOverflow([]);
		return new JSONResponse(['overflow' => []]);
	}

	/**
	 * Which menu users get while they have not picked one themselves:
	 * true for the hamburger menu, false for the classic menu.
	 */
	#[FrontpageRoute(verb: 'PUT', url: '/api/admin/menu')]
	public function setDefaultMenu(mixed $useOriginalMenu = null): JSONResponse {
		if (!is_bool($useOriginalMenu)) {
			return $this->invalid();
		}
		$this->settings->setDefaultUseOriginalMenu($useOriginalMenu);
		return new JSONResponse(['useOriginalMenu' => $this->settings->getDefaultUseOriginalMenu()]);
	}

	/**
	 * Whether the classic menu always shows app names (true) or only while hovered
	 * (false), for users who have not picked this themselves.
	 */
	#[FrontpageRoute(verb: 'PUT', url: '/api/admin/labels')]
	public function setDefaultLabels(mixed $alwaysShowLabels = null): JSONResponse {
		if (!is_bool($alwaysShowLabels)) {
			return $this->invalid();
		}
		$this->settings->setDefaultAlwaysShowLabels($alwaysShowLabels);
		return new JSONResponse(['alwaysShowLabels' => $this->settings->getDefaultAlwaysShowLabels()]);
	}

	// Personal values

	#[NoAdminRequired]
	#[FrontpageRoute(verb: 'PUT', url: '/api/order')]
	public function setOrder(mixed $order = null): JSONResponse {
		$userId = $this->userId();
		if ($userId === null) {
			return $this->unauthorized();
		}
		$ids = $this->orderList->sanitize($order);
		if ($ids === null) {
			return $this->invalid();
		}
		$this->settings->setUserOrder($userId, $ids);
		return new JSONResponse(['order' => $this->settings->getUserOrder($userId)]);
	}

	#[NoAdminRequired]
	#[FrontpageRoute(verb: 'DELETE', url: '/api/order')]
	public function resetOrder(): JSONResponse {
		$userId = $this->userId();
		if ($userId === null) {
			return $this->unauthorized();
		}
		$this->settings->setUserOrder($userId, []);
		return new JSONResponse(['order' => []]);
	}

	#[NoAdminRequired]
	#[FrontpageRoute(verb: 'PUT', url: '/api/overflow')]
	public function setOverflow(mixed $overflow = null): JSONResponse {
		$userId = $this->userId();
		if ($userId === null) {
			return $this->unauthorized();
		}
		$ids = $this->orderList->sanitize($overflow);
		if ($ids === null) {
			return $this->invalid();
		}
		$this->settings->setUserOverflow($userId, $ids);
		return new JSONResponse(['overflow' => $this->settings->getUserOverflow($userId) ?? []]);
	}

	#[NoAdminRequired]
	#[FrontpageRoute(verb: 'DELETE', url: '/api/overflow')]
	public function resetOverflow(): JSONResponse {
		$userId = $this->userId();
		if ($userId === null) {
			return $this->unauthorized();
		}
		$this->settings->setUserOverflow($userId, null);
		return new JSONResponse(['overflow' => $this->settings->getDefaultOverflow()]);
	}

	/**
	 * Personal switches. Only the flags present in the request change; for
	 * useOriginalMenu and alwaysShowLabels, JSON null forgets the choice so the
	 * admin default applies again.
	 */
	#[NoAdminRequired]
	#[FrontpageRoute(verb: 'PUT', url: '/api/menu')]
	public function setMenu(): JSONResponse {
		$userId = $this->userId();
		if ($userId === null) {
			return $this->unauthorized();
		}

		/** flag => whether null (follow the admin default) is allowed */
		$flags = ['useOriginalMenu' => true, 'alwaysShowLabels' => true, 'hideOverflowButton' => false];
		$params = $this->request->getParams();
		$changes = [];
		foreach ($flags as $name => $nullable) {
			if (!array_key_exists($name, $params)) {
				continue;
			}
			$value = $params[$name];
			if (!is_bool($value) && !($nullable && $value === null)) {
				return $this->invalid();
			}
			$changes[$name] = $value;
		}
		if ($changes === []) {
			return $this->invalid();
		}

		foreach ($changes as $name => $value) {
			match ($name) {
				'useOriginalMenu' => $this->settings->setUseOriginalMenu($userId, $value),
				'alwaysShowLabels' => $this->settings->setAlwaysShowLabels($userId, $value),
				'hideOverflowButton' => $this->settings->setHideOverflowButton($userId, (bool)$value),
			};
		}

		return new JSONResponse([
			'useOriginalMenu' => $this->settings->getUseOriginalMenu($userId),
			'hasMenuChoice' => $this->settings->hasUserMenuChoice($userId),
			'alwaysShowLabels' => $this->settings->getAlwaysShowLabels($userId),
			'hasLabelsChoice' => $this->settings->hasUserLabelsChoice($userId),
			'hideOverflowButton' => $this->settings->getHideOverflowButton($userId),
		]);
	}

	private function userId(): ?string {
		$user = $this->userSession->getUser();
		return $user instanceof IUser ? $user->getUID() : null;
	}

	private function invalid(): JSONResponse {
		return new JSONResponse(['message' => $this->l10n->t('Invalid value')], Http::STATUS_BAD_REQUEST);
	}

	private function unauthorized(): JSONResponse {
		return new JSONResponse(['message' => $this->l10n->t('Not logged in')], Http::STATUS_UNAUTHORIZED);
	}
}

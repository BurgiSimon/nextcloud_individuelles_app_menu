<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Service;

use OCP\INavigationManager;

/**
 * The app entries of the current user's navigation, for the settings forms.
 * The header itself reads the same list from core's "apps" initial state.
 */
class NavigationEntries {
	public function __construct(
		private INavigationManager $navigationManager,
	) {
	}

	/**
	 * App entries in the order Nextcloud produced.
	 *
	 * @return list<array{id: string, name: string, icon: string}>
	 */
	public function apps(): array {
		$entries = [];
		/** @var array<array-key, mixed> $all entries come from apps and are checked, not trusted */
		$all = $this->navigationManager->getAll(INavigationManager::TYPE_APPS);
		foreach ($all as $entry) {
			if (!is_array($entry)) {
				continue;
			}
			$id = $entry['id'] ?? '';
			$href = $entry['href'] ?? '';
			if (!is_string($id) || $id === '' || !is_string($href) || $href === '') {
				continue;
			}
			$type = $entry['type'] ?? 'link';
			if ($type !== 'link') {
				continue;
			}
			$name = $entry['name'] ?? '';
			$icon = $entry['icon'] ?? '';
			$entries[] = [
				'id' => $id,
				'name' => is_string($name) && $name !== '' ? $name : $id,
				'icon' => is_string($icon) ? $icon : '',
			];
		}
		return $entries;
	}
}

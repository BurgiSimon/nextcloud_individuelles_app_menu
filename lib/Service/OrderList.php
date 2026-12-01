<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Service;

/**
 * Lists of navigation entry ids, as stored in the config (a JSON array of strings)
 * and as received from the browser (anything).
 */
class OrderList {
	/** More entries than any real navigation has; keeps a stored list small. */
	public const MAX_ENTRIES = 250;
	public const MAX_ID_LENGTH = 128;

	/**
	 * @return list<string>
	 */
	public function decode(string $json): array {
		if ($json === '') {
			return [];
		}
		try {
			/** @var mixed $decoded */
			$decoded = json_decode($json, true, 8, JSON_THROW_ON_ERROR);
		} catch (\JsonException) {
			return [];
		}
		return $this->sanitize($decoded) ?? [];
	}

	/**
	 * @param list<string> $ids
	 */
	public function encode(array $ids): string {
		return json_encode($ids, JSON_THROW_ON_ERROR);
	}

	/**
	 * Keep valid ids in the given order and drop duplicates.
	 *
	 * Ids are checked by shape only, not against the navigation of the current user:
	 * an admin default may name apps the admin cannot see (group restricted apps),
	 * and an id that matches no app is simply ignored when the menu is drawn.
	 *
	 * @return list<string>|null null when the value is not a list at all
	 */
	public function sanitize(mixed $ids): ?array {
		if (!is_array($ids)) {
			return null;
		}
		$seen = [];
		$result = [];
		foreach ($ids as $id) {
			if (!is_string($id) || !$this->isValidId($id) || isset($seen[$id])) {
				continue;
			}
			$seen[$id] = true;
			$result[] = $id;
			if (count($result) >= self::MAX_ENTRIES) {
				break;
			}
		}
		return $result;
	}

	public function isValidId(string $id): bool {
		return $id !== ''
			&& strlen($id) <= self::MAX_ID_LENGTH
			&& preg_match('/[\x00-\x1F\x7F]/', $id) !== 1;
	}
}

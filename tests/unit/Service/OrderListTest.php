<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Tests\Unit\Service;

use OCA\HeaderAppMenu\Service\OrderList;
use PHPUnit\Framework\TestCase;

class OrderListTest extends TestCase {
	private OrderList $list;

	protected function setUp(): void {
		$this->list = new OrderList();
	}

	public function testSanitizeKeepsOrderAndDropsDuplicatesAndJunk(): void {
		$this->assertSame(
			['files', 'activity', 'external_index1'],
			$this->list->sanitize(['files', 'files', '', 5, null, ['x'], "bad\x01id", 'activity', 'external_index1']),
		);
	}

	public function testSanitizeRejectsNonLists(): void {
		$this->assertNull($this->list->sanitize('files'));
		$this->assertNull($this->list->sanitize(null));
		$this->assertSame([], $this->list->sanitize([]));
	}

	public function testSanitizeCapsLengthAndCount(): void {
		$this->assertSame([], $this->list->sanitize([str_repeat('a', OrderList::MAX_ID_LENGTH + 1)]));
		$many = array_map(static fn (int $i): string => 'app' . $i, range(1, OrderList::MAX_ENTRIES + 20));
		$this->assertCount(OrderList::MAX_ENTRIES, $this->list->sanitize($many) ?? []);
	}

	public function testDecodeIsForgiving(): void {
		$this->assertSame([], $this->list->decode(''));
		$this->assertSame([], $this->list->decode('{not json'));
		$this->assertSame([], $this->list->decode('"files"'));
		$this->assertSame(['files', 'deck'], $this->list->decode('["files","deck","files"]'));
	}

	public function testEncodeRoundTrips(): void {
		$this->assertSame(['a', 'b'], $this->list->decode($this->list->encode(['a', 'b'])));
		$this->assertSame('[]', $this->list->encode([]));
	}
}

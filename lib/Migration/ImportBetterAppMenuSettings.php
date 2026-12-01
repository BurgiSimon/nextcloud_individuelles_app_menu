<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Migration;

use OCA\HeaderAppMenu\Service\BetterAppMenuImporter;
use OCP\Migration\IOutput;
use OCP\Migration\IRepairStep;

/**
 * Runs once, when the app is installed: takes over the orders and choices made with
 * the "Better app menu" app, if that app was ever used on this instance.
 */
class ImportBetterAppMenuSettings implements IRepairStep {
	public function __construct(
		private BetterAppMenuImporter $importer,
	) {
	}

	public function getName(): string {
		return 'Import settings of the Better app menu app';
	}

	public function run(IOutput $output): void {
		$result = $this->importer->import();
		if ($result['appValues'] > 0 || $result['userValues'] > 0) {
			$output->info(sprintf(
				'Imported %d admin default(s) and %d personal value(s) of %d user(s) from %s',
				$result['appValues'],
				$result['userValues'],
				$result['users'],
				BetterAppMenuImporter::SOURCE_APP,
			));
		}
	}
}

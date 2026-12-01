<?php

declare(strict_types=1);

/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\HeaderAppMenu\Command;

use OCA\HeaderAppMenu\Service\BetterAppMenuImporter;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;

/**
 * occ header_app_menu:import-better-app-menu [--overwrite]
 */
class ImportBetterAppMenu extends Command {
	public function __construct(
		private BetterAppMenuImporter $importer,
	) {
		parent::__construct();
	}

	protected function configure(): void {
		$this
			->setName('header_app_menu:import-better-app-menu')
			->setDescription('Copy admin defaults and personal choices from the Better app menu app')
			->addOption('overwrite', null, InputOption::VALUE_NONE, 'Replace values that already exist in Header app menu');
	}

	protected function execute(InputInterface $input, OutputInterface $output): int {
		$result = $this->importer->import((bool)$input->getOption('overwrite'));
		$output->writeln(sprintf(
			'Imported %d admin default(s) and %d personal value(s) of %d user(s).',
			$result['appValues'],
			$result['userValues'],
			$result['users'],
		));
		return 0;
	}
}

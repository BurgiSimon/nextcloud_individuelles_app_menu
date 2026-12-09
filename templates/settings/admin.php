<?php
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Administration > Header app menu. The list is filled by js/header_app_menu-settings.js
 * from initial state; the radios are rendered here so they work at once.
 *
 * @var array{appName: string, defaultUseOriginalMenu: bool, defaultAlwaysShowLabels: bool} $_
 * @var \OCP\IL10N $l
 */
$useOriginal = !empty($_['defaultUseOriginalMenu']);
$alwaysShowLabels = !empty($_['defaultAlwaysShowLabels']);
$checked = static fn (bool $value): string => $value ? ' checked="checked"' : '';
?>
<div id="header-app-menu-admin" class="section header-app-menu-settings" data-mode="admin">
	<h2><?php p($_['appName']); ?></h2>

	<h3 id="header-app-menu-default-menu-heading"><?php p($l->t('Default menu')); ?></h3>
	<p class="settings-hint"><?php p($l->t('The menu users get until they choose one themselves under Personal settings > Appearance and accessibility.')); ?></p>
	<div class="header-app-menu-settings__radios" role="radiogroup" aria-labelledby="header-app-menu-default-menu-heading">
		<div class="header-app-menu-settings__option">
			<input type="radio" class="radio" name="header-app-menu-default-menu" id="header-app-menu-default-classic" value="classic"<?php print_unescaped($checked(!$useOriginal)); ?>>
			<label for="header-app-menu-default-classic"><?php p($l->t('Classic menu (app icons in the header)')); ?></label>
		</div>
		<div class="header-app-menu-settings__option">
			<input type="radio" class="radio" name="header-app-menu-default-menu" id="header-app-menu-default-hamburger" value="hamburger"<?php print_unescaped($checked($useOriginal)); ?>>
			<label for="header-app-menu-default-hamburger"><?php p($l->t('Hamburger menu (Nextcloud\'s apps menu)')); ?></label>
		</div>
	</div>
	<p id="header-app-menu-default-menu-status" class="settings-hint" role="status"></p>

	<h3 id="header-app-menu-default-labels-heading"><?php p($l->t('App names')); ?></h3>
	<p class="settings-hint"><?php p($l->t('When the classic menu shows the app names under the icons, for users who have not chosen this themselves.')); ?></p>
	<div class="header-app-menu-settings__radios" role="radiogroup" aria-labelledby="header-app-menu-default-labels-heading">
		<div class="header-app-menu-settings__option">
			<input type="radio" class="radio" name="header-app-menu-default-labels" id="header-app-menu-default-labels-hover" value="hover"<?php print_unescaped($checked(!$alwaysShowLabels)); ?>>
			<label for="header-app-menu-default-labels-hover"><?php p($l->t('Only on hover')); ?></label>
		</div>
		<div class="header-app-menu-settings__option">
			<input type="radio" class="radio" name="header-app-menu-default-labels" id="header-app-menu-default-labels-always" value="always"<?php print_unescaped($checked($alwaysShowLabels)); ?>>
			<label for="header-app-menu-default-labels-always"><?php p($l->t('Always')); ?></label>
		</div>
	</div>
	<p id="header-app-menu-default-labels-status" class="settings-hint" role="status"></p>

	<h3><?php p($l->t('Default order')); ?></h3>
	<p class="settings-hint"><?php p($l->t('Default order of the header icons. Users who have not arranged their own icons follow this order.')); ?></p>
	<p class="settings-hint"><?php p($l->t('Checked apps stay in the overflow menu for users who have not chosen their own.')); ?></p>
	<ul id="header-app-menu-order" class="header-app-menu-settings__list" aria-label="<?php p($l->t('Header icon order')); ?>"></ul>
	<div class="header-app-menu-settings__actions">
		<button type="button" id="header-app-menu-save" class="primary" disabled><?php p($l->t('Save')); ?></button>
		<button type="button" id="header-app-menu-reset" disabled><?php p($l->t('Use Nextcloud order')); ?></button>
	</div>
	<p id="header-app-menu-status" class="settings-hint" role="status"></p>
</div>

<?php
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Administration > Header app menu. The list is filled by js/header_app_menu-settings.js
 * from initial state; the default-menu radios are rendered here so they work at once.
 *
 * @var array{defaultUseOriginalMenu: bool} $_
 * @var \OCP\IL10N $l
 */
$useOriginal = !empty($_['defaultUseOriginalMenu']);
?>
<div id="header-app-menu-admin" class="section header-app-menu-settings" data-mode="admin">
	<h2><?php p($l->t('Header app menu')); ?></h2>

	<h3><?php p($l->t('Default menu')); ?></h3>
	<p class="settings-hint"><?php p($l->t('The menu users get until they choose one themselves under Personal settings > Appearance and accessibility.')); ?></p>
	<div class="header-app-menu-settings__radios" role="radiogroup" aria-label="<?php p($l->t('Default menu')); ?>">
		<div class="header-app-menu-settings__option">
			<input type="radio" class="radio" name="header-app-menu-default-menu" id="header-app-menu-default-icons" value="icons"<?php if (!$useOriginal) { ?> checked="checked"<?php } ?>>
			<label for="header-app-menu-default-icons"><?php p($l->t('App icons in the header')); ?></label>
		</div>
		<div class="header-app-menu-settings__option">
			<input type="radio" class="radio" name="header-app-menu-default-menu" id="header-app-menu-default-original" value="original"<?php if ($useOriginal) { ?> checked="checked"<?php } ?>>
			<label for="header-app-menu-default-original"><?php p($l->t('Original apps menu')); ?></label>
		</div>
	</div>
	<p id="header-app-menu-default-menu-status" class="settings-hint" role="status"></p>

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

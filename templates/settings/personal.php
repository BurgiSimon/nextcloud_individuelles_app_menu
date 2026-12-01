<?php
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Personal > Appearance and accessibility. Replaces Nextcloud's own "Navigation bar
 * settings" block while the icon bar is in use (see css/header_app_menu-settings.css).
 * The list is filled by js/header_app_menu-settings.js from initial state.
 *
 * @var array{settings: array<string, mixed>|null} $_
 * @var \OCP\IL10N $l
 */
$settings = is_array($_['settings'] ?? null) ? $_['settings'] : [];
$checked = static fn (string $key): string => empty($settings[$key]) ? '' : ' checked="checked"';
?>
<div id="header-app-menu-personal" class="header-app-menu-settings<?php if (!empty($settings['useOriginalMenu'])) { ?> header-app-menu-settings--locked<?php } ?>" data-mode="personal">
	<h2><?php p($l->t('Navigation bar settings')); ?></h2>
	<p class="settings-hint"><?php p($l->t('Set the order of the header icons. Without a personal order, the admin default is used. The original apps menu keeps Nextcloud\'s own order. The app opened after login stays as Nextcloud configured it.')); ?></p>
	<p class="settings-hint"><?php p($l->t('Checked apps stay in the overflow menu. Saving a personal choice replaces the admin default.')); ?></p>

	<div class="header-app-menu-settings__option">
		<input type="checkbox" id="header-app-menu-original" class="checkbox"<?php print_unescaped($checked('useOriginalMenu')); ?>>
		<label for="header-app-menu-original"><?php p($l->t('Use the original apps menu')); ?></label>
	</div>
	<p class="settings-hint header-app-menu-settings__default">
		<span id="header-app-menu-default-hint"></span>
		<button type="button" id="header-app-menu-follow-default" class="header-app-menu-settings__link" hidden><?php p($l->t('Use the administrator\'s default')); ?></button>
	</p>

	<div class="header-app-menu-settings__option header-app-menu-settings__option--lockable">
		<input type="checkbox" id="header-app-menu-hide-overflow" class="checkbox"<?php print_unescaped($checked('hideOverflowButton')); ?>>
		<label for="header-app-menu-hide-overflow"><?php p($l->t('Hide the overflow button')); ?></label>
	</div>
	<p class="settings-hint header-app-menu-settings__option--lockable"><?php p($l->t('Apps that do not fit, and apps kept in the overflow menu, are not reachable from the bar.')); ?></p>

	<div class="header-app-menu-settings__option header-app-menu-settings__option--lockable">
		<input type="checkbox" id="header-app-menu-hide-utility" class="checkbox"<?php print_unescaped($checked('hideUtilityEntry')); ?>>
		<label for="header-app-menu-hide-utility"><?php p($l->t('Hide the app store entry')); ?></label>
	</div>
	<p class="settings-hint header-app-menu-settings__option--lockable"><?php p($l->t('This also removes More apps for administrators.')); ?></p>

	<ul id="header-app-menu-order" class="header-app-menu-settings__list" aria-label="<?php p($l->t('Header icon order')); ?>"></ul>
	<div class="header-app-menu-settings__actions">
		<button type="button" id="header-app-menu-save" class="primary" disabled><?php p($l->t('Save')); ?></button>
		<button type="button" id="header-app-menu-reset" disabled><?php p($l->t('Use admin order')); ?></button>
	</div>
	<p id="header-app-menu-status" class="settings-hint" role="status"></p>
</div>

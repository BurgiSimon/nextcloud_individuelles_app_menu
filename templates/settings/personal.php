<?php
/**
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Personal > Appearance and accessibility. Replaces Nextcloud's own "Navigation bar
 * settings" block while the classic menu is in use (see css/header_app_menu-settings.css).
 * The list is filled by js/header_app_menu-settings.js from initial state.
 *
 * @var array{settings: array<string, mixed>|null} $_
 * @var \OCP\IL10N $l
 */
$settings = is_array($_['settings'] ?? null) ? $_['settings'] : [];
$useOriginal = !empty($settings['useOriginalMenu']);
$checked = static fn (bool $value): string => $value ? ' checked="checked"' : '';
?>
<div id="header-app-menu-personal" class="header-app-menu-settings<?php if ($useOriginal) { ?> header-app-menu-settings--locked<?php } ?>" data-mode="personal">
	<h2><?php p($l->t('Navigation bar settings')); ?></h2>

	<h3 id="header-app-menu-menu-heading"><?php p($l->t('Menu')); ?></h3>
	<div class="header-app-menu-settings__radios" role="radiogroup" aria-labelledby="header-app-menu-menu-heading">
		<div class="header-app-menu-settings__option">
			<input type="radio" class="radio" name="header-app-menu-menu" id="header-app-menu-menu-classic" value="classic"<?php print_unescaped($checked(!$useOriginal)); ?>>
			<label for="header-app-menu-menu-classic"><?php p($l->t('Classic menu (app icons in the header)')); ?></label>
		</div>
		<div class="header-app-menu-settings__option">
			<input type="radio" class="radio" name="header-app-menu-menu" id="header-app-menu-menu-hamburger" value="hamburger"<?php print_unescaped($checked($useOriginal)); ?>>
			<label for="header-app-menu-menu-hamburger"><?php p($l->t('Hamburger menu (Nextcloud\'s apps menu)')); ?></label>
		</div>
	</div>
	<p class="settings-hint header-app-menu-settings__default">
		<span id="header-app-menu-menu-default-hint"></span>
		<button type="button" id="header-app-menu-menu-follow-default" class="header-app-menu-settings__link" aria-describedby="header-app-menu-menu-default-hint" hidden><?php p($l->t('Use default')); ?></button>
	</p>
	<p id="header-app-menu-menu-status" class="settings-hint" role="status"></p>

	<h3 class="header-app-menu-settings__option--lockable"><?php p($l->t('Classic menu')); ?></h3>
	<div class="header-app-menu-settings__option header-app-menu-settings__option--lockable">
		<input type="checkbox" id="header-app-menu-labels" class="checkbox"<?php print_unescaped($checked(!empty($settings['alwaysShowLabels']))); ?>>
		<label for="header-app-menu-labels"><?php p($l->t('Always show app names')); ?></label>
	</div>
	<p class="settings-hint header-app-menu-settings__default header-app-menu-settings__option--lockable">
		<span id="header-app-menu-labels-default-hint"></span>
		<button type="button" id="header-app-menu-labels-follow-default" class="header-app-menu-settings__link" aria-describedby="header-app-menu-labels-default-hint" hidden><?php p($l->t('Use default')); ?></button>
	</p>

	<div class="header-app-menu-settings__option header-app-menu-settings__option--lockable">
		<input type="checkbox" id="header-app-menu-hide-overflow" class="checkbox"<?php print_unescaped($checked(!empty($settings['hideOverflowButton']))); ?>>
		<label for="header-app-menu-hide-overflow"><?php p($l->t('Hide the overflow button')); ?></label>
	</div>
	<p class="settings-hint header-app-menu-settings__option--lockable"><?php p($l->t('Apps that do not fit, and apps kept in the overflow menu, are not reachable from the bar.')); ?></p>
	<p id="header-app-menu-classic-status" class="settings-hint" role="status"></p>

	<h3 class="header-app-menu-settings__option--lockable"><?php p($l->t('Header icon order')); ?></h3>
	<p class="settings-hint header-app-menu-settings__option--lockable"><?php p($l->t('Set the order of the header icons. Without a personal order, the default order is used. The hamburger menu keeps Nextcloud\'s own order. The app opened after login stays as Nextcloud configured it.')); ?></p>
	<p class="settings-hint header-app-menu-settings__option--lockable"><?php p($l->t('Checked apps stay in the overflow menu. Saving a personal choice replaces the admin default.')); ?></p>
	<ul id="header-app-menu-order" class="header-app-menu-settings__list" aria-label="<?php p($l->t('Header icon order')); ?>"></ul>
	<div class="header-app-menu-settings__actions">
		<button type="button" id="header-app-menu-save" class="primary" disabled><?php p($l->t('Save')); ?></button>
		<button type="button" id="header-app-menu-reset" disabled><?php p($l->t('Use admin order')); ?></button>
	</div>
	<p id="header-app-menu-status" class="settings-hint" role="status"></p>
</div>

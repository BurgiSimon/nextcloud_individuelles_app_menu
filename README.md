# Header app menu

A Nextcloud app (34 and 35) that shows apps as sortable icons in the header, in the
style of the navigation bar of Nextcloud 33 and earlier. Anyone who prefers
Nextcloud's current apps menu can switch back to it.

![The header with app icons; hovering the bar shows the app names](screenshots/header-bar.png)

Its features follow the [Better app menu](https://apps.nextcloud.com/apps/better_app_menu)
app by Timo Triebensky (AGPL-3.0), reimplemented from scratch, with two additions:

- **Admin setting for the default menu.** Administration > Header app menu > *Default menu*
  decides whether users get the app icons or the original apps menu while they have
  not made their own choice. The personal checkbox *Use the original apps menu*
  starts at that value; a user who changes it keeps their choice and can go back to
  the default with *Use the administrator's default*.
- **German translation**, informal (`de`, "du") and formal (`de_DE`, "Sie").

## Features

- Icons that do not fit go into one *More apps* (⋯) menu and come back when there is room.
- Hovering the bar shows every app's name under its icon; unread counts show as a dot.
- In the ⋯ menu, *Allow order modification* lets you drag icons to reorder them, or move
  the focused icon with Alt + arrow key. Dragging an app onto *Hidden in overflow*
  keeps it in the menu.
- Administrators set a default icon order and the apps kept in the overflow menu
  (Administration > Header app menu). Users follow it until they save their own.
- Users set their own order, overflow apps, menu choice, and can hide the overflow
  button or the app store entry (Personal > Appearance and accessibility). While the
  icon bar is in use, this replaces Nextcloud's own *Navigation bar settings* block;
  with the original menu chosen, Nextcloud's block is shown again.
- Quick actions from Nextcloud's apps menu (e.g. Office's *Text document*) stay
  reachable in the ⋯ menu.

## Screenshots

**The ⋯ menu** with apps that do not fit, the app store entry, quick actions and the
ordering switch (German, dark theme):

<img src="screenshots/overflow-menu-de-dark.png" alt="The overflow menu in German and dark theme" width="560">

**Administration > Header app menu**: the default menu for users, and the default
icon order with the apps kept in the overflow menu:

<img src="screenshots/admin-settings.png" alt="Admin settings with the default menu choice and the default order" width="640">

**Personal > Appearance and accessibility**: each user's own menu, order and
overflow apps:

<img src="screenshots/personal-settings.png" alt="Personal navigation bar settings" width="640">

## Install

1. Put the app into an apps directory, usually `custom_apps/`. The folder must be
   named after the app id, `header_app_menu`. Either extract the tarball from the
   [Releases](https://github.com/BurgiSimon/nextcloud_individuelles_app_menu/releases)
   page (or build it yourself with `make appstore`, see below):

   ```bash
   tar -xzf header_app_menu-1.0.0.tar.gz -C /var/www/nextcloud/custom_apps
   ```

   or clone this repository under that name:

   ```bash
   git clone https://github.com/BurgiSimon/nextcloud_individuelles_app_menu.git /var/www/nextcloud/custom_apps/header_app_menu
   ```

   Then give the web server user access:

   ```bash
   chown -R www-data:www-data /var/www/nextcloud/custom_apps/header_app_menu
   ```

2. If *Better app menu* is enabled, disable it first; both apps draw into the same place:

   ```bash
   sudo -u www-data php occ app:disable better_app_menu
   ```

3. Enable this app:

   ```bash
   sudo -u www-data php occ app:enable header_app_menu
   ```

On installation, the orders and choices saved with *Better app menu* (admin defaults
and every user's values) are copied over, so nobody has to arrange their icons again.
To copy them again later, for example after users changed them in the old app:

```bash
sudo -u www-data php occ header_app_menu:import-better-app-menu --overwrite
```

## Stored values

| Where | Key | Meaning |
|---|---|---|
| app config | `default_use_original_menu` | `true`: users get the original menu unless they choose |
| app config | `default_order`, `default_overflow` | JSON lists of navigation entry ids |
| user config | `use_original_menu` | the user's choice; missing = follow the admin |
| user config | `order`, `overflow` | JSON lists; missing = follow the admin |
| user config | `hide_overflow_button`, `hide_utility_entry` | booleans |

Example: make the original menu the default from the command line:

```bash
sudo -u www-data php occ config:app:set header_app_menu default_use_original_menu --type=boolean --value=true
```

## Development

The frontend is plain JavaScript (`js/`, `css/`), so there is no build step.

| Command | What |
|---|---|
| `composer install` | PHP dev tools |
| `make test` | PHPUnit unit tests and the Node tests of the header logic |
| `vendor/bin/psalm --no-cache` | static analysis (needs PHP 8.3.16+) |
| `vendor/bin/php-cs-fixer fix --dry-run --diff` | code style |
| `npm ci && npx playwright test` | browser tests against a running Nextcloud with the app enabled; see `playwright.config.ts` for the URL and accounts |
| `make l10n` | regenerate `l10n/` from `l10n/translations.py` |
| `make appstore` | validate `info.xml` and write `build/artifacts/header_app_menu-<version>.tar.gz` |

## Releasing

1. Set the new `<version>` in `appinfo/info.xml`, commit and push to `main`.
2. On GitHub, open *Releases > Draft a new release*, create the tag `v<version>`
   (for example `v1.1.0`) on `main`, and publish the release.
3. The *Release tarball* workflow (`.github/workflows/release.yml`) then runs the unit
   tests, builds `header_app_menu-<version>.tar.gz` with `make appstore`, and attaches
   it to the release together with a `.sha256` checksum file. If the tag does not match
   the version in `info.xml`, it stops without attaching anything.

GitHub takes the workflow for a release from the tagged commit, so a release whose tag
points at a commit from before the workflow existed (such as `v1.0.0`) does not start
it. For those, open *Actions > Release tarball > Run workflow* and enter the tag.
Running the workflow again replaces the attached files.

## License

AGPL-3.0-or-later, see `LICENSE`.

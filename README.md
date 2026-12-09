# Header app menu

A Nextcloud app (34 and 35) that brings back the **classic menu**: apps as sortable
icons in the header, in the style of the navigation bar of Nextcloud 33 and earlier.
Anyone who prefers Nextcloud's current **hamburger menu** can switch back to it.

| Name | What it is |
|---|---|
| Classic menu | this app's icon bar in the header |
| Hamburger menu | Nextcloud's own apps menu |

![The classic menu; hovering the bar shows the app names](screenshots/header-bar.png)

Its features follow the [Better app menu](https://apps.nextcloud.com/apps/better_app_menu)
app by Timo Triebensky (AGPL-3.0), reimplemented from scratch, with two additions:

- **Admin defaults for the menu and the app names.** Administration > Header app menu
  decides whether users get the classic menu or the hamburger menu (*Default menu*),
  and whether the classic menu shows the app names only on hover or always
  (*App names*), while users have not made their own choice. The personal settings
  start at those values; a user who changes one keeps their choice and can go back
  to the default with *Use default*.
- **German translation**, informal (`de`, "du") and formal (`de_DE`, "Sie").

## Features

- Icons that do not fit go into one *More apps* (⋯) menu and come back when there is room.
- App names show under the icons while the bar is hovered, or always (*Always show
  app names*); unread counts show as a dot.

  ![The classic menu with app names always shown](screenshots/header-bar-names.png)

- In the ⋯ menu, *Allow order modification* lets you drag icons to reorder them, or move
  the focused icon with Alt + arrow key. Dragging an app onto *Hidden in overflow*
  keeps it in the menu.
- Administrators set a default icon order and the apps kept in the overflow menu
  (Administration > Header app menu). Users follow it until they save their own.
- Users choose their menu and whether app names always show, set their own order and
  overflow apps, and can hide the overflow button (Personal > Appearance and
  accessibility). While the classic menu is in use, this replaces Nextcloud's own
  *Navigation bar settings* block; with the hamburger menu chosen, Nextcloud's block
  is shown again.
- The ⋯ menu has no app store entry; administrators reach the apps management through
  the user menu (*Apps*), as usual.
- Quick actions from Nextcloud's apps menu (e.g. Office's *Text document*) stay
  reachable in the ⋯ menu.

## Screenshots

**The ⋯ menu** with the apps that do not fit and the ordering switch (German, dark
theme). Quick actions of other apps, when there are any, show here too:

<img src="screenshots/overflow-menu-de-dark.png" alt="The overflow menu in German and dark theme" width="560">

**Administration > Header app menu**: the default menu for users, when app names
show, and the default icon order with the apps kept in the overflow menu:

<img src="screenshots/admin-settings.png" alt="Admin settings with the default menu, the app names choice and the default order" width="640">

**Personal > Appearance and accessibility**: each user's own menu, app names, order
and overflow apps:

<img src="screenshots/personal-settings.png" alt="Personal navigation bar settings" width="640">

## Install

1. Put the app into an apps directory, usually `custom_apps/`. The folder must be
   named after the app id, `header_app_menu`. Either extract the tarball from the
   [Releases](https://github.com/BurgiSimon/nextcloud_individuelles_app_menu/releases)
   page (or build it yourself with `make appstore`, see below):

   ```bash
   tar -xzf header_app_menu-1.2.0.tar.gz -C /var/www/nextcloud/custom_apps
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

## AIO edition

Each release also comes as an **AIO edition**, `header_app_menu-aio-<version>.tar.gz`:
the same app, named **App-Menü AIO** (*Header app menu AIO* in English) in the apps
list and in Administration, so it is clear at a glance that it is our build.

| | Standard edition | AIO edition |
|---|---|---|
| Tarball | `header_app_menu-<version>.tar.gz` | `header_app_menu-aio-<version>.tar.gz` |
| Name (German) | App-Menü in der Kopfzeile | App-Menü AIO |
| Name (English) | Header app menu | Header app menu AIO |

Everything else is identical: the code, the app id `header_app_menu`, the folder name,
the `occ` commands and the stored settings. Install it the same way (step 1 above, with
the AIO tarball). Because the id is the same, one Nextcloud runs one of the two at a
time, and switching edition is just replacing the folder: settings stay, nothing has to
be enabled again.

Only `appinfo/info.xml` differs. The app reads its name from there
(`lib/Service/AppName.php`), and `tools/edition.py` changes it while packaging; the
source tree is always the standard edition. To rename the edition, edit `EDITIONS` in
`tools/edition.py`.

## Stored values

| Where | Key | Meaning |
|---|---|---|
| app config | `default_use_original_menu` | `true`: users get the hamburger menu unless they choose |
| app config | `default_always_show_labels` | `true`: the classic menu always shows app names unless users choose |
| app config | `default_order`, `default_overflow` | JSON lists of navigation entry ids |
| user config | `use_original_menu` | `true`: hamburger menu, `false`: classic menu; missing = follow the admin |
| user config | `always_show_labels` | the user's choice; missing = follow the admin |
| user config | `order`, `overflow` | JSON lists; missing = follow the admin |
| user config | `hide_overflow_button` | boolean |

The keys keep the names they share with *Better app menu*. Version 1.1.0 removed the
app store entry and its switch; upgrading deletes the stored `hide_utility_entry` values.

Examples from the command line: make the hamburger menu the default, or always show
the app names:

```bash
sudo -u www-data php occ config:app:set header_app_menu default_use_original_menu --type=boolean --value=true
```

```bash
sudo -u www-data php occ config:app:set header_app_menu default_always_show_labels --type=boolean --value=true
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
| `make appstore EDITION=aio` | the same for the AIO edition: `build/artifacts/header_app_menu-aio-<version>.tar.gz` |
| `make appstore-all` | both tarballs |

## Releasing

1. Set the new `<version>` in `appinfo/info.xml`, commit and push to `main`.
2. On GitHub, open *Releases > Draft a new release*, create the tag `v<version>`
   (for example `v1.2.0`) on `main`, and publish the release.
3. The *Release tarball* workflow (`.github/workflows/release.yml`) then runs the unit
   tests, builds `header_app_menu-<version>.tar.gz` and the AIO edition
   `header_app_menu-aio-<version>.tar.gz` with `make appstore-all`, checks that the two
   differ only in their name, and attaches both to the release, each with a `.sha256`
   checksum file. If the tag does not match the version in `info.xml`, it stops without
   attaching anything.

GitHub takes the workflow for a release from the tagged commit, so a release whose tag
points at a commit from before the workflow existed (such as `v1.0.0`) does not start
it. For those, open *Actions > Release tarball > Run workflow* and enter the tag.
Running the workflow again replaces the attached files. Releases before 1.2.0 cannot
get an AIO tarball this way: their tagged code has no AIO edition yet.

## License

AGPL-3.0-or-later, see `LICENSE`.

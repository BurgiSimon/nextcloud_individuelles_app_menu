#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# Source of the German translations. Writes l10n/de.{js,json} (informal "du")
# and l10n/de_DE.{js,json} (formal "Sie"), the two German languages Nextcloud offers.
# Run from the app directory:  python3 l10n/translations.py
import json
import os

PLURAL = 'nplurals=2; plural=(n != 1);'

# English source string -> (de, de_DE); a plain string is used for both.
STRINGS = {
    # Names and headings
    'Header app menu': 'App-Menü in der Kopfzeile',
    'Navigation bar settings': 'Einstellungen der Navigationsleiste',
    'Default menu': 'Standardmenü',
    'Default order': 'Standardreihenfolge',
    'Header icon order': 'Reihenfolge der Symbole in der Kopfzeile',
    'Menu': 'Menü',
    'Classic menu': 'Klassisches Menü',
    'App names': 'App-Namen',

    # The two menus: this app's icon bar and Nextcloud's own apps menu
    'Classic menu (app icons in the header)': 'Klassisches Menü (App-Symbole in der Kopfzeile)',
    "Hamburger menu (Nextcloud's apps menu)": 'Hamburger-Menü (App-Menü von Nextcloud)',

    # Admin form
    'The menu users get until they choose one themselves under Personal settings > Appearance and accessibility.':
        'Das Menü, das Benutzer erhalten, bis sie unter Persönliche Einstellungen > Aussehen und Barrierefreiheit selbst eines wählen.',
    'Default order of the header icons. Users who have not arranged their own icons follow this order.':
        'Standardreihenfolge der Symbole in der Kopfzeile. Benutzer, die ihre Symbole nicht selbst angeordnet haben, folgen dieser Reihenfolge.',
    'Checked apps stay in the overflow menu for users who have not chosen their own.':
        'Markierte Apps bleiben für Benutzer ohne eigene Auswahl im Überlaufmenü.',
    'Use Nextcloud order': 'Nextcloud-Reihenfolge verwenden',
    'Users without their own choice now get the hamburger menu.':
        'Benutzer ohne eigene Wahl erhalten jetzt das Hamburger-Menü.',
    'Users without their own choice now get the classic menu.':
        'Benutzer ohne eigene Wahl erhalten jetzt das klassische Menü.',
    'When the classic menu shows the app names under the icons, for users who have not chosen this themselves.':
        'Wann das klassische Menü die App-Namen unter den Symbolen zeigt, für Benutzer, die dies nicht selbst gewählt haben.',
    'Only on hover': 'Nur beim Darüberfahren',
    'Always': 'Immer',
    'Users without their own choice now always see the app names.':
        'Benutzer ohne eigene Wahl sehen die App-Namen jetzt immer.',
    'Users without their own choice now see the app names only on hover.':
        'Benutzer ohne eigene Wahl sehen die App-Namen jetzt nur beim Darüberfahren.',

    # Personal form
    "Set the order of the header icons. Without a personal order, the default order is used. The hamburger menu keeps Nextcloud's own order. The app opened after login stays as Nextcloud configured it.": (
        'Lege die Reihenfolge der Symbole in der Kopfzeile fest. Ohne persönliche Reihenfolge gilt die Standardreihenfolge. Das Hamburger-Menü behält die Reihenfolge von Nextcloud. Die App, die nach der Anmeldung geöffnet wird, bleibt so, wie sie in Nextcloud eingestellt ist.',
        'Legen Sie die Reihenfolge der Symbole in der Kopfzeile fest. Ohne persönliche Reihenfolge gilt die Standardreihenfolge. Das Hamburger-Menü behält die Reihenfolge von Nextcloud. Die App, die nach der Anmeldung geöffnet wird, bleibt so, wie sie in Nextcloud eingestellt ist.',
    ),
    'Checked apps stay in the overflow menu. Saving a personal choice replaces the admin default.':
        'Markierte Apps bleiben im Überlaufmenü. Eine gespeicherte persönliche Auswahl ersetzt die Vorgabe der Administration.',
    'Use default': 'Standard verwenden',
    'The default applies.': 'Es gilt der Standard.',
    'The default is the classic menu.': 'Der Standard ist das klassische Menü.',
    'The default is the hamburger menu.': 'Der Standard ist das Hamburger-Menü.',
    'Always show app names': 'App-Namen immer anzeigen',
    'By default, app names are always shown.': 'Standardmässig werden die App-Namen immer angezeigt.',
    'By default, app names are only shown on hover.': 'Standardmässig erscheinen die App-Namen nur beim Darüberfahren.',
    'Hide the overflow button': 'Überlauf-Schaltfläche ausblenden',
    'Apps that do not fit, and apps kept in the overflow menu, are not reachable from the bar.':
        'Apps, die nicht in die Leiste passen, und Apps im Überlaufmenü sind dann über die Leiste nicht erreichbar.',
    'Use admin order': 'Admin-Reihenfolge verwenden',
    'Hide in overflow': 'Nur im Überlaufmenü',
    'Hide {app} in overflow': '{app} nur im Überlaufmenü zeigen',
    'Move {app} up': '{app} nach oben verschieben',
    'Move {app} down': '{app} nach unten verschieben',
    'Save': 'Speichern',
    'Saved': 'Gespeichert',
    'Saved. Reload the page to see the new order in the header.': (
        'Gespeichert. Lade die Seite neu, um die neue Reihenfolge in der Kopfzeile zu sehen.',
        'Gespeichert. Laden Sie die Seite neu, um die neue Reihenfolge in der Kopfzeile zu sehen.',
    ),
    'Reload the page to apply this.': (
        'Lade die Seite neu, um dies anzuwenden.',
        'Laden Sie die Seite neu, um dies anzuwenden.',
    ),
    'Could not save the order': 'Die Reihenfolge konnte nicht gespeichert werden',
    'Could not save the setting': 'Die Einstellung konnte nicht gespeichert werden',
    'Using the admin order': 'Die Admin-Reihenfolge wird verwendet',
    'Using the Nextcloud order': 'Die Nextcloud-Reihenfolge wird verwendet',

    # Header
    'More apps': 'Weitere Apps',
    'Hidden in overflow': 'Nur im Überlaufmenü',
    'Drag an app here to keep it in this menu': (
        'Ziehe eine App hierher, um sie in diesem Menü zu behalten',
        'Ziehen Sie eine App hierher, um sie in diesem Menü zu behalten',
    ),
    'Quick actions': 'Schnellaktionen',
    'Allow order modification': 'Reihenfolge ändern',
    'Drag icons to reorder them. Press Alt and an arrow key to move the focused icon.': (
        'Ziehe die Symbole, um sie neu anzuordnen. Mit Alt und einer Pfeiltaste verschiebst du das fokussierte Symbol.',
        'Ziehen Sie die Symbole, um sie neu anzuordnen. Mit Alt und einer Pfeiltaste verschieben Sie das fokussierte Symbol.',
    ),
    'Could not save the app order': 'Die App-Reihenfolge konnte nicht gespeichert werden',
    'Could not save which apps stay in the overflow menu': 'Die Auswahl für das Überlaufmenü konnte nicht gespeichert werden',

    # API errors
    'Invalid value': 'Ungültiger Wert',
    'Not logged in': 'Nicht angemeldet',
}


def write(lang, index):
    translations = {}
    for source, target in STRINGS.items():
        translations[source] = target[index] if isinstance(target, tuple) else target
    here = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(here, lang + '.json'), 'w', encoding='utf-8') as handle:
        json.dump({'translations': translations, 'pluralForm': PLURAL}, handle, ensure_ascii=False, indent=4)
        handle.write('\n')
    with open(os.path.join(here, lang + '.js'), 'w', encoding='utf-8') as handle:
        handle.write('OC.L10N.register(\n    "header_app_menu",\n    ')
        handle.write(json.dumps(translations, ensure_ascii=False, indent=4).replace('\n', '\n    '))
        handle.write(',\n"' + PLURAL + '");\n')


write('de', 0)
write('de_DE', 1)

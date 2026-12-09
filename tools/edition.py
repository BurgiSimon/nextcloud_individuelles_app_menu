#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# Turns a staged copy of the app into one of its editions. An edition is the same app,
# with the same id, code and settings; only the name in the apps list and in
# Administration differs, because the app takes that name from appinfo/info.xml
# (lib/Service/AppName.php). `make appstore EDITION=aio` runs this on the copy it
# packages; the source tree always stays the standard edition.
#
#   python3 tools/edition.py aio build/stage-aio/header_app_menu/appinfo/info.xml
import os
import re
import sys
from xml.sax.saxutils import escape

# Edition -> the <name> elements it replaces: language ('' is the untagged, English
# one; "de" also covers de_DE) -> new name.
EDITIONS = {
    'aio': {
        '': 'Header app menu AIO',
        'de': 'App-Menü AIO',
    },
}


def fail(message):
    print('edition.py: ' + message, file=sys.stderr)
    sys.exit(1)


def apply(edition, info_xml):
    source = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'appinfo', 'info.xml')
    if os.path.realpath(info_xml) == os.path.realpath(source):
        fail('refusing to change the source appinfo/info.xml; pass the staged copy')

    with open(info_xml, encoding='utf-8') as handle:
        text = handle.read()

    for lang, name in EDITIONS[edition].items():
        attributes = ' lang="%s"' % lang if lang else ''
        pattern = re.compile(r'<name%s>[^<]*</name>' % re.escape(attributes))
        found = len(pattern.findall(text))
        if found != 1:
            fail('expected one <name%s> in %s, found %d' % (attributes, info_xml, found))
        replacement = '<name%s>%s</name>' % (attributes, escape(name))
        text = pattern.sub(lambda _match: replacement, text)

    with open(info_xml, 'w', encoding='utf-8') as handle:
        handle.write(text)


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in EDITIONS:
        fail('usage: edition.py {%s} <staged appinfo/info.xml>' % ','.join(sorted(EDITIONS)))
    apply(sys.argv[1], sys.argv[2])

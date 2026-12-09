# SPDX-License-Identifier: AGPL-3.0-or-later

app_name := $(shell sed -n 's:.*<id>\(.*\)</id>.*:\1:p' appinfo/info.xml | head -n 1)
version := $(shell sed -n 's:.*<version>\(.*\)</version>.*:\1:p' appinfo/info.xml)
build_dir := build

# EDITION=aio packages the AIO edition: the same app (same id, code and settings) named
# "App-Menü AIO" ("Header app menu AIO" in English) in the apps list and in
# Administration. Left empty: the standard edition. See tools/edition.py.
EDITION ?=
suffix := $(if $(EDITION),-$(EDITION))
stage := $(build_dir)/stage$(suffix)
artifact := $(build_dir)/artifacts/$(app_name)$(suffix)-$(version).tar.gz

.PHONY: all l10n check-manifest test appstore appstore-all clean

all: appstore

# Regenerate l10n/de*.js and l10n/de*.json from l10n/translations.py.
l10n:
	python3 l10n/translations.py

# Validate appinfo/info.xml against the app store schema (needs xmllint: libxml2-utils
# on Debian/Ubuntu, preinstalled on macOS).
check-manifest:
	mkdir -p $(build_dir)
	curl -sSfo $(build_dir)/info.xsd https://apps.nextcloud.com/schema/apps/info.xsd
	xmllint --noout --schema $(build_dir)/info.xsd appinfo/info.xml

# Unit tests that need neither a browser nor a Nextcloud: PHP (after composer install) and JS.
test:
	vendor/bin/phpunit -c tests/phpunit.xml
	node --test 'tests/js/*.test.mjs'

# Release tarball: the app directory minus everything in .nextcloudignore, with the
# top-level directory named after the app id (what the app store and occ expect), in
# the edition EDITION names. The frontend is plain JavaScript; there is no build step.
appstore: check-manifest
	rm -rf $(stage)
	mkdir -p $(build_dir)/artifacts $(stage)/$(app_name)
	rsync -a --exclude-from=.nextcloudignore ./ $(stage)/$(app_name)/
ifneq ($(EDITION),)
	python3 tools/edition.py $(EDITION) $(stage)/$(app_name)/appinfo/info.xml
	xmllint --noout --schema $(build_dir)/info.xsd $(stage)/$(app_name)/appinfo/info.xml
endif
	chmod -R u=rwX,go=rX $(stage)/$(app_name)
	tar -czf $(artifact) -C $(stage) $(app_name)
	@echo "$(artifact)"

# The standard and the AIO tarball, one after the other.
appstore-all:
	$(MAKE) appstore
	$(MAKE) appstore EDITION=aio

clean:
	rm -rf $(build_dir) node_modules vendor

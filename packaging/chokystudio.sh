#!/bin/sh

appdir='/usr/lib/chokystudio'
exec "$appdir/neutralino-linux_x64" --path="$appdir" --res-mode=directory "$@"

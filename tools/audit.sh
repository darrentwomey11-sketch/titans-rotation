#!/bin/sh
# Audit the rotation engine in index.html for minute falloffs and broken floor rules.
# Usage: tools/audit.sh [max players missing, default 1] [-v]   (macOS: runs on the built-in JavaScript engine)
# MAX_IN=3 tools/audit.sh  checks plans made with "Most subs at one stop" set to 3 (default: no limit).
cd "$(dirname "$0")/.." || exit 1
MAX_OUT=${1:-1}; VERBOSE=false; [ "$2" = "-v" ] && VERBOSE=true
TMP=$(mktemp -t titans-audit).js
start=$(grep -n "^const Engine = " index.html | cut -d: -f1)
end=$(grep -n "^  return {fmt, makeSegments" index.html | cut -d: -f1)
{ sed -n "${start},$((end+1))p" index.html; echo "var MAX_OUT=$MAX_OUT, VERBOSE=$VERBOSE, MAX_IN=${MAX_IN:-0};"; cat tools/audit.js; } > "$TMP"
osascript -l JavaScript "$TMP"; rc=$?
rm -f "$TMP"; exit $rc

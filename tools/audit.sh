#!/bin/sh
# Audit the rotation engine in index.html for minute falloffs and broken floor rules.
# Usage: tools/audit.sh [max players missing, default 1] [-v]   (macOS: runs on the built-in JavaScript engine)
cd "$(dirname "$0")/.." || exit 1
MAX_OUT=${1:-1}; VERBOSE=false; [ "$2" = "-v" ] && VERBOSE=true
TMP=$(mktemp -t titans-audit).js
start=$(grep -n "^const Engine = " index.html | cut -d: -f1)
end=$(grep -n "^  return {fmt, makeSegments" index.html | cut -d: -f1)
{ sed -n "${start},$((end+1))p" index.html; echo "var MAX_OUT=$MAX_OUT, VERBOSE=$VERBOSE;"; cat tools/audit.js; } > "$TMP"
osascript -l JavaScript "$TMP"; rc=$?
rm -f "$TMP"; exit $rc

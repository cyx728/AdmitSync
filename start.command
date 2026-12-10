#!/bin/sh

script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd) || exit 1
PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export PATH

python_path=$(command -v python3 2>/dev/null)
if [ "$python_path" = /usr/bin/python3 ] && command -v xcode-select >/dev/null 2>&1; then
  xcode-select -p >/dev/null 2>&1 || python_path=
fi

if [ -n "$python_path" ] && "$python_path" -c 'from http.server import ThreadingHTTPServer' 2>/dev/null; then
  exec "$python_path" "$script_dir/scripts/serve.py"
fi

if command -v node >/dev/null 2>&1; then
  exec node "$script_dir/scripts/serve.cjs"
fi

printf '%s\n' 'Install Python 3 or Node.js to start the local AdmitSync preview.'
exit 1

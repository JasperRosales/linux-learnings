---
title: Debugging shell scripts
summary: Trace execution with bash -x and set -x, stop silent failures with set -euo pipefail, let shellcheck review your code, and recognise the classic bugs.
nodes: Debugging
---

Shell scripts fail in a characteristic way: not with a crash, but by doing the wrong thing quietly. A missing quote, an unquoted variable, a typo in a filename — bash carries on and your script deletes or overwrites something you did not intend. Here are the tools that catch that early.

## Tracing execution with bash -x

The single most useful debugging switch: `-x` prints every command **after** variable expansion, so you see what bash actually ran, not what you thought you wrote:

```bash
#!/bin/bash
# buggy.sh — meant to greet a user
user=$1
if [ $user = root ]; then
  echo "hi root"
fi
```

```bash
bash -x buggy.sh
```

```text
+ user=
+ '[' = root ']'
buggy.sh: line 4: [: =: unary operator expected
```

The `+`-prefixed lines are the trace: `[ = root ]` — the missing variable vanished and left `test` with one argument. The trace shows the *expanded* command, which is exactly the difference between guessing and knowing. (Newer bash messages vary slightly; the symptom is the same.)

## set -euo pipefail

Put this line near the top of every serious script:

```bash
#!/bin/bash
set -euo pipefail
```

Each letter changes how bash handles error:

| Flag | Default behaviour | With flag |
|---|---|---|
| `-e` | Keeps going after a failing command | Exits immediately when any command fails |
| `-u` | Expands unset variables as empty | `$undefined` is an error and exits |
| `-o pipefail` | A pipeline's status is its last command's | Fails if **any** stage fails |

Use `${VAR:?message}` for required variables — it expands to VAR or exits with the message. And know the limits of `-e`: commands whose failure you *expect* will still kill the script, so wrap them deliberately (`if grep -q ...; then`, or `|| true`).

:::note
Debug-only tracing can live in the script: `set -x` starts printing every executed command, `set +x` stops. A common pattern is a switch — `[[ ${DEBUG:-} ]] && set -x` — then run `DEBUG=1 ./script.sh` when you need the trace.
:::

## trap: running code on exit

`trap` runs a command when the shell exits or receives a signal. The classic use: print the line number where a `set -e` script died:

```bash
#!/bin/bash
set -euo pipefail
trap 'echo "error: script failed on line $LINENO" >&2' ERR
grep missing-string /etc/hostname >/dev/null
```

which prints:

```text
error: script failed on line 4
```

`trap ... ERR` fires whenever a command fails. Another standard trap is cleanup: `trap 'rm -rf "$tmpdir"' EXIT` deletes a temp directory whether the script succeeds, fails or is killed.

## shellcheck and common bugs

`shellcheck` is a static analyser that finds most mistakes in this lesson before you run anything — editors like VS Code run it automatically as you type:

```bash
sudo apt install shellcheck
shellcheck buggy.sh
```

```text
In buggy.sh line 4:
if [ $user = root ]; then
       ^-- SC2086: Double quote to prevent globbing and word splitting.
```

The bugs it catches, in rough order of how often they bite:

- **Unquoted variables** (`$1`, `$file`) — word splitting and globbing on spaces. Fix: `"$file"` everywhere, or `[[ ]]` in tests.
- **Missing shebang** — the script runs under `/bin/sh` (dash on Debian), where `[[`, arrays and `local` quirks produce errors far from the real cause.
- **CRLF line endings** — a script edited on Windows ends each line with `\r`; the shebang becomes `#!/bin/bash\r` and you get `bad interpreter: No such file or directory` even though `/bin/bash` exists. Fix with `sed -i 's/\r$//' script.sh`.
- **Unquoted test arguments** — `[ $x = y ]` explodes when `$x` is empty; use `[[ $x = y ]]` or `"$x"`.
- **Comparing numbers with `=`** or strings with `-eq` — silently wrong, never a crash.

:::warning
`set -e` does not apply inside `if` conditions, commands joined with `&&`/`||`, or pipelines except per `pipefail`. "Just add set -e" starts the conversation, not ends it — test the failure paths you care about.
:::

## Exercise: harden a script

This script has at least four bugs. Run it with `bash -x`, run `shellcheck` on it, and fix everything.

```bash exercise
#!/bin/bash
# messy.sh — copy *.txt files from $1 to a backup dir
set -euo pipefail
src=$1
backup=/tmp/backup$(date +%F)
mkdir $backup
for f in $(ls $src/*.txt); do
    cp $f $backup
done
echo "copied to $backup"
```

```bash solution
#!/bin/bash
# messy.sh — copy *.txt files from $1 to a backup dir
set -euo pipefail
src=${1:?usage: messy.sh DIR}
backup=/tmp/backup$(date +%F)
mkdir "$backup"
for f in "$src"/*.txt; do
  cp "$f" "$backup"
done
echo "copied to $backup"
```

The fixes: quote `mkdir`/`cp` targets, replace `$(ls ...)` with a glob, quote `$f`, and fail early with a message if `$1` is missing.

:::quiz
? What does `bash -x script.sh` show?
- Only the script's syntax errors
+ Every command after variable expansion, prefixed with +
- The script one line at a time, waiting for Enter
- Only the final exit status
> The xtrace prints each expanded command before it runs, revealing what bash actually executed.

? What does `set -u` change?
- Makes the script unbuffered
+ Makes expansion of an unset variable a fatal error instead of expanding to empty
- Runs the script as a different user
- Enables unicode mode
> With `-u`, `$typo` in your script stops the script rather than silently becoming an empty string.

? A script moved from Windows fails with "bad interpreter". Why?
- The shebang names a shell that is not installed
+ CRLF line endings leave a \r in the shebang path
- The file lacks execute permission
- bash is not in $PATH
> `#!/bin/bash\r` makes the kernel look for an interpreter with \r in its name.

? What does `trap 'rm -rf "$tmpdir"' EXIT` do?
- Ignores the EXIT signal
+ Runs the cleanup command whenever the script exits, success or failure
- Deletes the script at exit
- Exits the script immediately
> A trap on EXIT fires on script exit regardless of how it ended, which makes it ideal for temp-file cleanup.
:::

:::checklist
- I can trace a script with `bash -x` and read the expanded commands
- I can add `set -euo pipefail` and explain each flag
- I can use `trap` to print the failing line number or clean up temp files
- I can run `shellcheck` and act on its findings
- I can recognise unquoted-variable, missing-shebang and CRLF bugs on sight
:::

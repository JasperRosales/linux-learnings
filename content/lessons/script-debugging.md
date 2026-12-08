---
title: Finding out why a script fails
summary: Trace execution with bash -x and set -x, fail fast with set -euo pipefail, catch errors with trap, and use shellcheck to find bugs before running anything.
nodes: Debugging
---

Scripts fail in two ways: they crash loudly, or they silently do the wrong thing. Bash gives you tools for both — tracing to see *what ran*, strict mode to *stop early*, `trap` to *clean up*, and `shellcheck` to catch the whole class of bugs before you press enter.

## Tracing execution

`bash -x script.sh` (or `set -x` inside the script) prints every command after expansion, prefixed with `+` — output lines appear unprefixed, so you can tell them apart. Given this buggy script:

```bash
#!/bin/bash
name=$1
echo "Hello, ${name}!"
count=$(ls /var/log | wc -l)
echo "logs: $count"
```

run `bash -x greet.sh` with no argument and it prints:

```text
+ name=
+ echo 'Hello, !'
Hello, !
++ ls /var/log
++ wc -l
+ count=89
```

The trace shows `$1` expanded to nothing — the real bug (`logs: 89` is the script's own output). Turn tracing on for a single region with `set -x` / `set +x` rather than the whole script. A second classic: a script edited on Windows carries `\r` line endings, and bash reports `bad interpreter` or errors on innocuous lines — diagnose with `cat -A script.sh | head` (look for `^M$`), fix with `sed -i 's/\r$//' script.sh`.

## Strict mode: set -euo pipefail

By default bash sails on after failures — the line after a failed `mkdir` still runs. Three settings change that; put them on line two of every serious script:

| Setting | Effect |
|---|---|
| `set -e` | exit immediately when any command fails |
| `set -u` | error on unset variables (a `$1` typo dies instead of expanding to nothing) |
| `set -o pipefail` | a pipeline fails if *any* stage fails, not just the last |

Consider a two-line backup script: `mkdir -p "$dest"` then `cp /etc/hostname "$dest/"`. Without `-e`, a failed `mkdir` (no permission, say) would still run `cp` and the script would end claiming success — worse than crashing. With strict mode the script dies at the first failure with a real exit status. Two caveats: commands you *expect* to fail need `|| true` (or wrap them in `if`), and `grep` exiting 1 on "no match" counts as a failure, so guard it deliberately.

## trap and shellcheck

`trap` runs a command when the shell exits or receives a signal — the standard use is cleaning up temp files even when the script is interrupted:

```bash
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp /var/log/dpkg.log "$tmp/"
grep -c ' install ' "$tmp/dpkg.log"   # prints: 89
```

`trap ... EXIT` fires on success, error, or Ctrl-C alike, so the temp directory never leaks; `trap ... ERR` fires only on failures and is handy for logging which line died. Finally, install the linter: `sudo apt install shellcheck`, then `shellcheck script.sh`. It flags unquoted expansions (`SC2086: word splitting`), useless `cat` pipes, `$(ls)` loops, and missing quoting — most of the bugs from this course — with an explanation and a fix.

## Exercise: harden a script

Add strict mode at the top, trace only the copy step, and clean up the temp dir on any exit.

```bash exercise
tmp=$(mktemp -d)
cp /var/log/dpkg.log "$tmp/"
____ # turn on tracing here
cp "$tmp/dpkg.log" /tmp/dpkg-copy.log
____ # turn tracing off here
____ # remove $tmp whenever the script ends
```

```bash solution
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp /var/log/dpkg.log "$tmp/"
set -x
cp "$tmp/dpkg.log" /tmp/dpkg-copy.log
set +x
```

:::quiz
? What does `bash -x script.sh` print?
- Only the script's error messages
- The script with line numbers
+ Every command after variable expansion, prefixed with `+`
- The script's exit status
> The xtrace option shows each expanded command as it runs, which reveals what variables really contained.

? What does `set -u` change?
- Makes the script print usage on bad arguments
+ Makes the script error out when it uses an unset variable
- Runs the script as a different user
- Turns off command tracing
> Without `-u`, `$1` with no argument silently expands to empty; with it, bash stops with "unbound variable".

? Why pair `mktemp -d` with `trap 'rm -rf "$tmp"' EXIT`?
- mktemp requires a trap to allocate the directory
- EXIT traps only run when the script succeeds
+ The trap removes the temp dir on success, failure or Ctrl-C, so it never leaks
- It makes the script exit faster
> EXIT fires no matter how the shell ends, which is exactly when cleanup should happen.
:::

:::checklist
- I can trace a script with `bash -x` and read the `+`-prefixed output
- I can explain what each of `-e`, `-u` and `-o pipefail` does
- I can clean up temp files with `trap ... EXIT`
- I can run `shellcheck` and act on its diagnostics
:::

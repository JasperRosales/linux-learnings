---
title: Loops in bash
summary: for over lists, ranges and globs; while and read for line-by-line processing; until, break, continue, and iterating command output without word-splitting disasters.
nodes: Loops
---

The whole reason to write a script instead of typing commands is repetition. Bash has `for` (a known list of things), `while` (loop while something is true), `until`, and controls for leaving loops early.

## for over lists, ranges and globs

The simplest form walks through a fixed list of words. `for` splits its list on whitespace, so an item with spaces must be quoted as written: `for f in "my report.txt" notes.md; do` iterates exactly twice. For numeric ranges use brace expansion (`for i in {1..5}`), and `seq` when a bound comes from a variable — braces expand before variables, so `{1..$n}` does not work. Here is a realistic loop — check each package and report:

```bash
for pkg in curl git jq; do
  dpkg -s "$pkg" >/dev/null 2>&1 && echo "$pkg installed" || echo "$pkg missing"
done
```

which prints:

```text
curl installed
jq missing
```

:::warning
Never write `for f in $(ls /var/log)`. Parsing `ls` breaks on filenames with spaces and newlines. The glob `for f in /var/log/*.log` expands correctly no matter what the files are named.
:::

## while and reading lines

`while` repeats as long as its condition command succeeds. The most common condition is `read`, which pulls one line from stdin; combined with redirection it processes a file line by line:

```bash
while IFS=: read -r user _ uid _ _ home shell; do
  if [[ $uid -ge 1000 && $shell != /usr/sbin/nologin ]]; then
    echo "$user -> $home"
  fi
done < /etc/passwd
```

which prints `asper -> /home/asper`. The pieces: `IFS=:` makes `read` split fields on colons — perfect for `/etc/passwd`; `-r` stops backslashes being eaten (use it in every `read`); the spare `_` variables soak up fields you do not want; `done < file` redirects the whole loop's stdin, no `cat` needed. Beware of `cmd | while read ...`: the pipe puts the loop in a **subshell**, so counters set inside it vanish afterwards. The redirection form (or process substitution, below) avoids that.

`until` is `while` upside-down — loop *until* the condition succeeds, e.g. wait for a network: `until ping -c1 -W1 example.org >/dev/null 2>&1; do sleep 2; done`.

Inside any loop, `break` exits the loop immediately, `continue` skips to the next iteration, and `break 2` exits two nested levels at once. A retry loop combines them: `for attempt in $(seq 1 5); do curl -fsS -m5 https://example.org/health >/dev/null && break; sleep 3; done`.

## Iterating command output safely

For filenames that may contain spaces, the robust pattern is NUL-delimited output with `read -d ''`:

```bash
while IFS= read -r -d '' f; do
  echo "found: $f"
done < <(find /var/log -name '*.log' -print0)
```

`-d ''` makes `read` stop at NUL instead of newline, and `-print0` produces NUL-terminated names — no character that can appear in a filename can fool this loop. The `< <(cmd)` syntax is **process substitution**: it feeds the command's output as if it were a file, without the subshell problem a pipe causes. Word splitting is the recurring villain of bash loops: quote your variables, avoid `$(ls)`, prefer globs or `-print0` — and let `shellcheck` catch the rest.

## Exercise: big-file hunter

Print files in a directory larger than 10 MB, with a count.

```bash exercise
dir=$1; count=0
while IFS= read -r -d '' f; do
  du -h "$f"; ____
done < <(find "$dir" -type f -size +10M ____ )
echo "total: $count files"
```

```bash solution
dir=$1; count=0
while IFS= read -r -d '' f; do
  du -h "$f"; count=$((count + 1))
done < <(find "$dir" -type f -size +10M -print0)
echo "total: $count files"
```

:::quiz
? Which loop correctly iterates over all .conf files in /etc without breaking on spaces?
- `for f in $(ls /etc/*.conf); do ...`
- `for f in $(find /etc -name '*.conf'); do ...`
+ `for f in /etc/*.conf; do ...`
- `for f in ls /etc/*.conf; do ...`
> The glob expands inside the `for` word list, handling spaces correctly; `$(ls)` splits on whitespace.

? In `while IFS=: read -r user _ uid ...`, what does `IFS=:` do?
- Sets the shell's field separator for the whole script
- Colon-separates the output
+ Makes this `read` split the line into fields on colons, only for that one command
- Strips colons from the input
> Prefixing `IFS=` applies to just the `read`, so /etc/passwd lines split into colon-separated fields.

? Why prefer `< <(find ... -print0)` over `find ... | while read`?
- Process substitution is faster
+ With a pipe, the loop runs in a subshell, so counters set inside it are lost afterwards
- Pipes cannot handle files
- `read` cannot read from a pipe
> Loop-in-a-subshell variables do not survive; process substitution keeps the loop in the current shell.
:::

:::checklist
- I can write `for` loops over lists, numeric ranges and globs
- I can explain why `for f in $(ls ...)` is always the wrong choice
- I can read a file line by line with `while IFS=: read -r` and field variables
- I can use `until` for waiting loops and `break`/`continue` to control flow
- I can iterate `find` output safely with `-print0` and `read -d ''`
:::

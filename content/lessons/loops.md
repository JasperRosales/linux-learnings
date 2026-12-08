---
title: Loops in bash
summary: for over lists, ranges and globs; while and read for line-by-line processing; until, break, continue, and piping command output into a loop without word-splitting disasters.
nodes: Loops
---

The whole reason to write a script instead of typing commands is repetition. Bash has `for` (a known list of things), `while` (loop while something is true), `until`, and controls for leaving loops early.

## for over lists, ranges and globs

The simplest form walks through a fixed list of words:

```bash
for pkg in curl git jq tree; do
  dpkg -s "$pkg" >/dev/null 2>&1 && echo "$pkg installed" || echo "$pkg missing"
done
```

which prints:

```text
curl installed
jq missing
tree installed
```

`for` splits its list on whitespace, so an item with spaces must be quoted as written: `for f in "my report.txt" notes.md; do` iterates exactly twice. For numeric ranges use brace expansion, and `seq` when a bound comes from a variable (braces expand before variables, so `{1..$n}` does not work):

```bash
for i in {1..5}; do echo "attempt $i"; done
for i in $(seq 0 10 100); do echo "offset $i"; done
```

The loop you will write most often iterates over files — and the right tool is a glob, never `ls`:

```bash
#!/bin/bash
for log in /var/log/*.log; do
  [[ -e $log ]] || continue        # no matches: pattern stays literal
  echo "$(basename "$log"): $(wc -l < "$log") lines"
done
```

which prints:

```text
auth.log: 412 lines
dpkg.log: 89 lines
kern.log: 1560 lines
```

:::warning
Never write `for f in $(ls /var/log)`. Parsing `ls` breaks on filenames with spaces and newlines. The glob expands correctly no matter what the files are named.
:::

## while and reading lines

`while` repeats as long as its condition command succeeds. The most common condition is `read`, which pulls one line from stdin; combined with redirection it processes a file line by line:

```bash
#!/bin/bash
# users.sh — list each real login account with its home dir
while IFS=: read -r user _ uid _ _ home shell; do
  if [[ $uid -ge 1000 && $shell != /usr/sbin/nologin ]]; then
    echo "$user -> $home"
  fi
done < /etc/passwd
```

which prints:

```text
asper -> /home/asper
```

Walking through the pieces:

- `IFS=:` makes `read` split fields on colons instead of whitespace — perfect for `/etc/passwd`.
- `-r` stops backslashes being eaten; use it in every `read`.
- The spare `_` variables soak up fields you do not want.
- `done < file` redirects the whole loop's stdin; no `cat` needed.

The same pattern pipes command output into a loop — but beware: with `cmd | while read ...`, the loop runs in a **subshell**, so counters and results set inside it vanish afterwards. The redirection form (or process substitution, below) avoids that.

## until, break and continue

`until` is `while` upside-down: loop *until* the condition succeeds. Handy for waiting:

```bash
until ping -c1 -W1 example.org >/dev/null 2>&1; do
  echo "waiting for network..."
  sleep 2
done
echo "network is up"
```

Inside any loop, `break` exits the loop immediately, `continue` skips to the next iteration, and `break 2` exits two nested levels at once. A bounded retry loop puts them together:

```bash
for attempt in $(seq 1 5); do
  if curl -fsS -m5 https://example.org/health >/dev/null; then
    echo "service healthy after $attempt attempt(s)"
    break
  fi
  echo "attempt $attempt failed, retrying..."
  sleep 3
done
```

## Iterating command output safely

For filenames from `find` that may contain spaces, the robust pattern is NUL-delimited output with `read -d ''`:

```bash
while IFS= read -r -d '' f; do
  echo "found: $f"
done < <(find /var/log -name '*.log' -print0)
```

`-d ''` makes `read` stop at NUL instead of newline, and `-print0` produces NUL-terminated names — no character that can appear in a filename can fool this loop. The `< <(cmd)` syntax is **process substitution**: it feeds the command's output as if it were a file, without the subshell problem a pipe causes.

:::note
Word splitting is the recurring villain of bash loops. Quote your variables ("$f"), avoid `$(ls)`, and prefer globs or `-print0`. The debugging lesson shows how `shellcheck` catches these mistakes automatically.
:::

## Exercise: big-file hunter

Write `bigfind.sh DIR SIZE_MB` that prints files in DIR larger than SIZE_MB using `find -size`, and counts how many it found.

```bash exercise
#!/bin/bash
# bigfind.sh DIR SIZE_MB
dir=$1
min=${2:-10}
count=0
while IFS= read -r -d '' f; do
  du -h "$f"
  ____
done < <(find "$dir" -type f -size +"${min}M" ____ )
echo "total: $count files"
```

```bash solution
#!/bin/bash
# bigfind.sh DIR SIZE_MB
dir=$1
min=${2:-10}
count=0
while IFS= read -r -d '' f; do
  du -h "$f"
  count=$((count + 1))
done < <(find "$dir" -type f -size +"${min}M" -print0)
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

? What does `continue` do inside a loop?
- Restarts the loop from the first iteration
+ Skips the rest of this iteration and starts the next one
- Exits the loop entirely
- Exits the script
> `continue` jumps to the next pass of the loop; `break` is what exits the loop.
:::

:::checklist
- I can write `for` loops over lists, numeric ranges and globs
- I can explain why `for f in $(ls ...)` is always the wrong choice
- I can read a file line by line with `while IFS=: read -r` and field variables
- I can use `until` for waiting loops and `break`/`continue` to control flow
- I can iterate `find` output safely with `-print0` and `read -d ''`
:::

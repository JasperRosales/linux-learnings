---
title: Making decisions in scripts
summary: if/elif/else, test expressions, file checks, string and number comparisons, the && and || shortcuts, and case statements for multi-way choices.
nodes: Conditionals
---

Scripts get useful when they can react: run this *only if* the file exists, do *that* unless the backup failed. Bash gives you two tools: `if` with a test, and `case` for many options.
## if, then, elif, else
The semicolon before `then` is what lets `if` and `then` share a line:

```bash
#!/bin/bash
if [ $# -eq 0 ]; then
  echo "no arguments"
elif [ $# -eq 1 ]; then
  echo "one argument: $1"
else
  echo "several: $*"
fi
```

The part in `[ ... ]` is a command — the builtin `test`, spelled with a bracket. Like every command it exits 0 (success) or non-zero (failure), and `if` simply runs `then` on success. That mental model unlocks everything: **any command that can succeed or fail can be an if condition**:

```bash
if grep -q root /etc/passwd; then
  echo "root account exists"
fi
```
## test, [ ] and [[ ]]
`test expr` and `[ expr ]` are the same command; `[[ expr ]]` is a bash keyword that is more forgiving and more powerful. Spaces are mandatory inside brackets: `[ "$x" = "y" ]`, never `["$x"="y"]`. Always quote variables inside `[ ]` — an empty unquoted variable vanishes and becomes a syntax error. The tests you will use daily:

| Test | Meaning |
|---|---|
| `[ -e file ]` | file or directory exists |
| `[ -f file ]` | exists and is a regular file |
| `[ -d path ]` | exists and is a directory |
| `[ -r f ]` / `[ -w f ]` | readable / writable |
| `[ -z str ]` / `[ -n str ]` | string is empty / not empty |
| `[ "$a" = "$b" ]` | strings equal (`!=` for not) |
| `[ "$a" -eq "$b" ]` | numbers equal (`-ne` `-lt` `-le` `-gt` `-ge`) |

:::warning
Never compare numbers with `=` or strings with `-eq`. `[ "05" -eq 5 ]` is true, `[ "05" = 5 ]` is false. Strings use `=`; numbers use `-eq`, `-lt` and friends.
:::

A realistic guard clause — check inputs before doing anything. Inside `[[ ]]` the quotes can be dropped, because the keyword handles empty and spaced values correctly:

```bash
#!/bin/bash
# backup.sh DEST
[[ -d $1 ]] || { echo "error: '$1' is not a directory" >&2; exit 1; }
[[ -w $1 ]] || { echo "error: '$1' is not writable" >&2; exit 1; }
echo "backing up to $1..."
```

Error messages go to `>&2` (stderr) so they stay visible even when stdout is piped somewhere.
## && and || shortcuts
Because conditions are just exit statuses, `cmd1 && cmd2` runs the second only if the first succeeded, and `cmd1 || cmd2` only if it failed:

```bash
mkdir -p /var/backups/app || echo "could not create backup dir"
grep -q '^asper' /etc/passwd && echo "user exists"
[ -f /etc/nginx/nginx.conf ] && echo "nginx installed" || echo "no nginx"
```

which prints:

```text
user exists
nginx installed
```

Keep the shorthand short. `cond && cmd || fallback` is *not* an if/else — if `cmd` itself fails, the fallback runs too. For anything with more than one command per branch, write a real `if`.
## case statements
When one variable could match many patterns — a command argument, a menu choice — a chain of `elif`s gets ugly. `case` matches a value against glob-style patterns top to bottom and stops at the first hit:

```bash
#!/bin/bash
# ctl.sh start|stop|status
case $1 in
  start)  echo "starting service" ;;
  stop)   echo "stopping service" ;;
  status) echo "running" ;;
  *)
    echo "usage: $0 {start|stop|status}" >&2
    exit 1
    ;;
esac
```

Patterns are globs, not regexes: `st*` would match `start` and `stop` but not `status`. `*)` is the catch-all, conventionally the last branch for usage errors. Each branch may end in `;;` (run no further patterns); `;;&` continues testing later patterns — a rarely needed bash extra. Case is how most system scripts dispatch on `$1`, so you will recognise it the moment you open an init script.

## Exercise: install checker

Write `check.sh PKG` that reports whether a Debian package is installed, using `dpkg -s`, distinguishing installed, not installed and unknown.

```bash exercise
#!/bin/bash
____ # if $1 is missing, print usage and exit 1
case $(dpkg -s "$1" >/dev/null 2>&1; ____) in
  0) echo "$1 is installed" ;;
  ____) echo "$1 is not installed" ;;
  *) echo "$1 is unknown" ;;
esac
```

```bash solution
#!/bin/bash
[ $# -ne 1 ] && { echo "usage: $0 PKG"; exit 1; }
case $(dpkg -s "$1" >/dev/null 2>&1; echo $?) in
  0) echo "$1 is installed" ;;
  1) echo "$1 is not installed" ;;
  *) echo "$1 is unknown" ;;
esac
```

:::quiz
? What is the exit status convention that `if` relies on?
- 0 means failure, 1 means success
+ 0 means success, anything non-zero means failure
- Success is signalled by printing "true"
- Exit statuses only matter for scripts
> Every command exits 0 on success; `if` runs the `then` branch exactly when the condition exits 0.

? Why is `[ -f $file ] && rm $file || echo missing` risky as an if/else replacement?
- `[ ]` cannot be combined with `&&`
+ If `rm $file` fails after the file existed, `echo missing` runs too
- `||` binds tighter than `&&`
- It prints the file contents
> The right side of `&&` is not an else-branch: any failure in the middle command triggers the final `||` command.

? In a `case` statement, what does the pattern `*)` mean?
- Any pattern containing a literal asterisk
+ Catch-all: matches anything the earlier patterns did not
- Comment marker
- Repeats the previous pattern
> `*` is the glob that matches everything, so it is conventionally the last branch for usage errors.
:::

:::checklist
- I can write if/elif/else blocks with correct bracket spacing
- I can choose the right file test (`-f`, `-d`, `-e`) and comparison (`=` vs `-eq`)
- I can explain when `[[ ]]` is safer than `[ ]`
- I can use `&&` and `||` for short conditional commands and know their limits
- I can dispatch on an argument with a `case` statement
:::

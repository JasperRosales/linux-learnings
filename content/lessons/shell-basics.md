---
title: How bash reads a line
summary: Parsing, expansions ($VAR, ~, *, $(...)), quoting single vs double, echo vs printf, and environment variables with env and export.
nodes: Environment Variables
---

When you type `ls -l ~ "$USER"`, a lot happens before anything runs. Bash parses the line, splits it into words, performs **expansions**, finds the command on disk, and then runs it. Understanding this pipeline is the difference between memorising incantations and knowing why they work.

## Parsing a line

Bash processes a line roughly in this order:

1. **Tokenise** into words and operators (`|`, `>`, `&&`, ...).
2. **Alias and function lookup** for the first word.
3. **Brace expansion** — `a{1,2}` becomes `a1 a2`.
4. **Tilde expansion** — `~` becomes your home directory.
5. **Parameter/variable expansion** — `$VAR` becomes the variable's value.
6. **Command substitution** — `$(cmd)` becomes the command's output.
7. **Word splitting** — unquoted results are split on whitespace.
8. **Globbing** — `*.txt` becomes matching filenames.
9. **Execute**, splitting the first word into command and arguments.

Only step 9 runs a program. Everything before it is the shell rearranging text.

## The four expansions you will use daily

```bash
echo $HOME
```

```text
/home/asper
```

**Variable expansion.** `$NAME` or `${NAME}` (braces needed when glued to text: `${NAME}sh`).

```bash
echo ~
```

```text
/home/asper
```

**Tilde expansion.** `~` alone is your home; `~alice` is alice's; `~/projects` is a path.

```bash
echo *.conf
```

```text
ant.conf  lighttpd.conf  sshd_config.bak  syslog.conf
```

**Globbing** — the shell expands the pattern against filenames *before* running `echo`. Common patterns: `*` (any string), `?` (one char), `[abc]` (one of those chars), `**` (recursive, with `globstar`).

```bash
echo "today is $(date +%A)"
```

```text
today is Tuesday
```

**Command substitution.** `$(cmd)` runs the command and substitutes its stdout. Nested, readable, everywhere in scripts.

## Quoting: single vs double

This is where people lose hours. **Double quotes allow expansions; single quotes allow nothing.**

```bash
name="world"
echo "hello $name"
```

```text
hello world
```

```bash
echo 'hello $name'
```

```text
hello $name
```

```bash
echo "Date: $(date +%F)"
```

```text
Date: 2026-12-08
```

```bash
echo 'Date: $(date +%F)'
```

```text
Date: $(date +%F)
```

Use **double quotes** when you want variables expanded (nearly always — they also protect spaces in values). Use **single quotes** when you want the literal text — essential for `grep` patterns, `sed` scripts and `awk` programs where `$` means something else.

:::warning
Unquoted variables break on spaces: `rm $file` with `file="my notes.txt"` tries to delete `my` and `notes.txt`. Always write `rm "$file"`.
:::

## echo and printf

`echo` is fine for quick output; `printf` is predictable and portable.

```bash
echo "line 1\nline 2"
```

```text
line 1\nline 2
```

(bash's builtin `echo` without `-e` prints the literal `\n`.)

```bash
echo -e "line 1\nline 2"
printf "%s scored %d%%\n" "asper" 92
```

```text
line 1
line 2
asper scored 92%
```

`printf` uses format strings (`%s` string, `%d` integer, `%f` float, `\n` newline) and does **not** add a trailing newline unless you ask. Prefer it in scripts.

## Environment variables

Environment variables are inherited by every process a shell starts. Your shell has a built-in set:

```bash
env | sort | head -6
```

```text
HOME=/home/asper
LANG=en_GB.UTF-8
PATH=/usr/local/bin:/usr/bin:/bin:/usr/games
SHELL=/bin/bash
TERM=xterm-256color
USER=asper
```

Key ones: `HOME`, `USER`, `SHELL`, `PATH` (next lesson), `LANG`, `TERM`, `PWD`, `EDITOR`, `PS1`.

### Shell variables vs environment variables

```bash
myvar="local only"
echo $myvar
```

```text
local only
```

```bash
bash -c 'echo $myvar'
```

```text

```

A plain assignment creates a **shell variable** — visible only in this shell. `export` promotes it to an **environment variable**, inherited by child processes:

```bash
export myvar="visible to children"
bash -c 'echo $myvar'
```

```text
visible to children
```

You can combine the two steps: `export EDITOR=vim`. To make it permanent, add the line to `~/.bashrc` (or `~/.profile` for login shells). To remove it: `unset myvar`.

:::note
`export` is not magic — it just sets the `exported` attribute on a shell variable. `export -n myvar` un-exports it without deleting the value. `env` shows only the exported ones; `set` shows all shell variables.
:::

:::exercise Watch the difference
Create a shell variable, confirm a subshell cannot see it, then export it and confirm the subshell can. Then print today's weekday with command substitution inside double quotes.

```bash exercise
myvar="hello"
bash -c 'echo "subshell sees: $myvar"'
# now make it visible
bash -c 'echo "subshell sees: $myvar"'
echo "today is $(date +%A)"
```

```bash solution
myvar="hello"
bash -c 'echo "subshell sees: $myvar"'   # empty
export myvar
bash -c 'echo "subshell sees: $myvar"'   # hello
echo "today is $(date +%A)"
```
:::

:::quiz
? What does `echo 'cost is $5'` print?
- `cost is ` (variable expansion failed)
+ `cost is $5`
- An error
- `cost is 5`
> Single quotes suppress all expansion — the `$` is literal text.

? Which construct runs a command and substitutes its output?
- `$var`
- `~`
- `*`
+ `$(command)`
> Command substitution `$(cmd)` replaces itself with the command's stdout.

? What does `export VAR=value` do that `VAR=value` alone does not?
- Makes it read-only
- Makes it a number
+ Puts it in the environment, so child processes inherit it
- Saves it to ~/.bashrc
> Unexported variables stay local to the shell; exported ones pass to children.

? Why prefer `printf` over `echo` in scripts?
- printf is faster
- echo cannot print strings
+ printf has predictable format strings and no portability surprises
- printf works only with numbers
> `echo` behaves differently across shells and needs `-e` for escapes; `printf` is consistent.
:::

:::checklist
- I can explain the order bash uses: tokenise, expand, glob, then execute
- I know `$VAR`, `~`, `*` and `$(...)` and what each expands to
- I choose single quotes for literal text and double quotes for expansion
- I can distinguish shell variables from environment variables with `env`
- I can export a variable and make it permanent in `~/.bashrc`
:::

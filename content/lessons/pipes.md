---
title: How does the pipe glue commands together?
summary: The single most Linux idea there is: pipe the output of one command into the input of the next. Build real pipelines, understand exit statuses, and chain commands with &&, || and ;.
nodes: pipe | tee
---

A pipe takes the stdout of one command and plugs it into the stdin of the next. That is the whole trick — and the reason Unix tools are small and single-purpose. `grep` does not need to know about files or counting; it just transforms a stream, and the shell decides where the stream comes from and goes.

```bash
ps aux | grep ssh | wc -l
```

```text
3
```

Read it right to left: *a count* (`wc -l`) *of ssh processes* (`grep ssh`) *in the full process list* (`ps aux`). Each stage runs **simultaneously** as a separate process, with the kernel passing bytes between them — nothing touches disk. Build pipelines one stage at a time: run `ps aux | grep ssh`, look at it, then append `| wc -l`. You will see this pattern constantly; the text-processing lessons reuse this `sales.log`:

```text
2026-12-01 london keyboard 2 49.99
2026-12-01 paris mouse 1 24.50
2026-12-02 berlin keyboard 3 149.97
2026-12-02 london monitor 1 199.00
2026-12-03 berlin mouse 4 98.00
2026-12-03 paris keyboard 1 49.99
```

How many sales did london make?

```bash
grep london sales.log | wc -l
```

```text
2
```

The same trick finds what is eating your disk — measure with `du`, rank with `sort -rh`, trim with `head`, and silence unreadable-entry errors:

```bash
du -sh /etc/* 2>/dev/null | sort -rh | head -3
```

```text
3.4M	/etc/ssl
1.9M	/etc/selinux
588K	/etc/ssh
```

## Exit status: $?

Every command finishes with an **exit status**: `0` means success, anything else is failure. `$?` holds the last command's status — zero-is-good trips up programmers from languages where zero means false, but "no problems" is one state while there are many ways to fail:

```bash
grep keyboard sales.log > /dev/null; echo $?
grep kiwi sales.log; echo $?
```

```text
0
1
```

Pipelines complicate things: by default `$?` is the exit status of the **last** stage, so a failed `grep` inside `grep x file | wc -l` still reports success. `set -o pipefail` makes a pipeline fail if *any* stage fails.

## && || and ;: chaining commands

- `a && b` — run `b` **only if** `a` succeeded
- `a || b` — run `b` **only if** `a` failed
- `a ; b` — run `b` regardless

```bash
mkdir -p backup && cp sales.log backup/
ls /root 2>/dev/null || echo "cannot read /root"
```

```text
cannot read /root
```

`&&` is everywhere in scripts: only copy the backup if the directory was created. `||` gives inline error handling: `cmd || echo "it failed"`.

## xargs: turning output into arguments

Pipes feed **stdin**, but some commands do not read stdin — they want filenames as **arguments**. `xargs` collects lines from stdin and builds a command line from them: the first command below passes every file containing `TODO` to `wc -l`; the second deletes the `.tmp` files `find` lists. Without `xargs`, `rm` would sit waiting for keyboard input.

```bash
grep -rl TODO . | xargs wc -l
find . -name "*.tmp" | xargs rm -f
```

:::warning
`xargs` splits input on whitespace, so filenames with spaces break — and worse, `xargs rm` turns a file named `-important` into an option. Use `xargs -0` paired with `find -print0` (null-delimited), or `xargs -d '\n'`, when filenames are not fully under your control.
:::

:::exercise Three pipelines
Using `sales.log`, build in stages: (1) count berlin's sales, (2) show the item names (column 3) in alphabetical order, (3) keep a visible copy of the london lines in `london.log` while still seeing them on screen.

```bash exercise
# hints: grep + wc; cut + sort; tee
grep berlin sales.log
```

```bash solution
grep berlin sales.log | wc -l
cut -d' ' -f3 sales.log | sort
grep london sales.log | tee london.log
```
:::

:::quiz
? What does `cmd1 | cmd2` connect?
- cmd1's stdout to cmd2's stdout
+ cmd1's stdout to cmd2's stdin
- cmd1's stderr to cmd2's stdin
- The two commands' exit statuses
> The pipe wires standard output of the left command into standard input of the right one.

? When is a command's exit status considered success?
- When it prints nothing
- When it returns 1
+ When it returns 0
- When it writes no errors
> By Unix convention 0 means success and non-zero values indicate kinds of failure.

? What does `a && b` do?
- Runs both always, in parallel
- Runs b only if a failed
+ Runs b only if a succeeded
- Pipes a's output into b
> `&&` short-circuits: b runs only when a's exit status is 0. `||` is the opposite.

? Why is `find ... | xargs rm` sometimes dangerous?
- xargs makes rm recursive
+ Filenames with spaces or leading dashes get misinterpreted
- xargs ignores the exit status
- It cannot be combined with grep
> Whitespace splitting turns "my file.txt" into two names, and a name starting with `-` becomes an option. Use `find -print0 | xargs -0`.
:::

:::checklist
- I can read a multi-stage pipeline and say what each stage does
- I can inspect and use `$?`, and explain why zero means success
- I can chain commands with `&&`, `||` and `;`
- I know when a command needs `xargs`, and the `-0`/`-d` safety flags
:::

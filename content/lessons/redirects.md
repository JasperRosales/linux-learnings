---
title: Where does output go? stdin, stdout and stderr
summary: Every command reads from standard input and writes to standard output and standard error. Learn to redirect each stream, silence output with /dev/null, and capture both streams at once.
nodes: stdout / stdin / stderr | Redirects
---

Every Linux process starts with three open streams: standard input (**stdin**, fd 0, usually the keyboard), standard output (**stdout**, fd 1, the terminal) and standard error (**stderr**, fd 2, also the terminal). The numbers matter because bash's redirection operators are built on them — `>` is really `1>`, and `2>` means "redirect stream 2". The shell rewires things *before* the command runs; `ls` never knows its output went to a file.

## Redirecting output: `>` and `>>`

```bash
ls /etc | head -3 > etc-list.txt
echo "snapshot done" >> etc-list.txt
cat etc-list.txt
```

```text
alternatives
apt
bash.bashrc
snapshot done
```

`>` creates (or **truncates** — empties!) the file and writes stdout into it; `>>` appends instead of clobbering.

:::warning
`>` empties the destination the moment you press Enter, even if the command then fails — typing `> important.conf` alone deletes its contents. `set -o noclobber` makes bash refuse to overwrite with `>`.
:::

## Separating stdout from stderr

Errors do not follow normal redirection: `ls /fake > out.txt` still splatters on screen, because the message went to stderr. Redirect it with `2>`:

```bash
ls /fake /etc/hostname 2> errors.txt > results.txt
cat errors.txt
```

```text
ls: cannot access '/fake': No such file or directory
```

| Syntax | Meaning |
|---|---|
| `cmd > f 2>&1` | stdout to `f`, then stderr to *wherever stdout now points* |
| `cmd &> f` | bash shorthand for both streams into `f` |
| `cmd 2> /dev/null` | throw errors away, keep normal output |

The odd `2>&1` reads as "make stream 2 a copy of stream 1", and order matters: `cmd 2>&1 > file` copies stderr to the *terminal* (where stdout pointed first) and only then sends stdout to the file — almost never what you want. Keeping the streams separate is the point: `grep pattern *.conf > matches.txt` saves matches to the file while "permission denied" warnings stay visible.

:::note
`/dev/null` is a device that accepts anything and yields nothing. `ping -c1 -W1 host > /dev/null 2>&1; echo $?` gives a clean screen but keeps the exit status — ideal for scripts that only care whether something worked.
:::

## Feeding input: `<` and tee

Just as `>` rewires stdout, `<` rewires stdin so a command reads a file: `wc -l < /etc/passwd` prints `43` (with no filename echoed back, unlike `wc -l /etc/passwd`), and programs that *only* read stdin need it.

Redirection is either/or — output goes to the file and you see nothing. `tee` splits the stream like a T-junction, passing it through while writing a copy (add `-a` to append):

```bash
du -sh /var/log | tee disk-usage.txt
ps aux | tee ps-snapshot.txt | grep apache | wc -l
```

```text
612M	/var/log
```

:::help
`>` and `<` are **shell** syntax, handled by bash before the command runs. That is why `sudo cmd > file` can fail with "Permission denied" — the *shell* (as you) opens the file, not sudo. Workarounds: `sudo sh -c 'cmd > file'`, or write somewhere you own.
:::

:::exercise Capture both streams
Run one command that produces output on both streams, capture them into separate files, then merge them into a single file.

```bash exercise
# stdout to ok.txt, stderr to err.txt, then combine into all.txt
ls /etc/passwd /no/such/dir
```

```bash solution
ls /etc/passwd /no/such/dir > ok.txt 2> err.txt
cat ok.txt err.txt
cat ok.txt > all.txt && cat err.txt >> all.txt
```
:::

:::quiz
? Which stream do error messages go to by default?
- stdout, just like normal output
+ stderr
- stdin
- The shell prints them itself, outside the process
> Programs write diagnostics to stream 2 (stderr) so they survive redirection of normal output.

? What does `2>&1` do?
- Sends stdout to file descriptor 2
+ Makes stderr go to wherever stdout currently points
- Merges two commands into one
- Redirects stream 2 to /dev/null
> It duplicates stream 1 into stream 2; order matters, so it must come *after* the `>` setting stdout's destination.

? When would you use `tee` instead of `>`?
- When the output file is very large
+ When you want to see the output and save it at the same time
- When you need stderr captured too
- `tee` is faster than the shell's redirection
> `tee` passes input through to stdout while also writing a copy to a file.
:::

:::checklist
- I can name the three standard streams and their file descriptor numbers
- I can use `>`, `>>`, `2>`, `2>&1` and `&>`, and know that order matters in `2>&1`
- I can silence unwanted output with `/dev/null` and feed a file to stdin with `<`
- I can use `tee` to watch output while saving it to a file
:::

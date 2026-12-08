---
title: How do I look inside a file without opening an editor?
summary: cat dumps it, less lets you roam and search, head and tail grab the ends (tail -f watches live), and wc and nl count and number it. These six cover 90% of file inspection.
nodes: head | tail | wc | nl
---

You will spend a surprising share of your Linux life just *looking* at files — logs, configs, data dumps. The tools are small, but each has one or two flags worth knowing cold.

## cat: dump it all

`cat` (short for *concatenate*) copies its input to stdout unchanged:

```bash
cat /etc/hostname
cat header.txt footer.txt > combined.txt
```

```text
my-labbox
```

Its real jobs are joining files and feeding stdin — but resist `cat big.log`; it floods the terminal with thousands of lines. That is what `less` is for. Useful flags: `-n` numbers lines, `-s` squeezes repeated blank lines, and `cat -A` shows invisible characters (tabs as `^I`, line ends as `$`) — the fastest way to debug a config file with a stray tab. There is also `tac`, which prints a file backwards line by line: occasionally brilliant for newest-last logs.

## less: roam, search, and even edit

`less big.log` fills the screen and waits. The essential keys:

| key | does |
|---|---|
| Space / `b` | next / previous page |
| ↑ ↓ or `j` `k` | line by line (vim-style) |
| `/pattern` | search forward; `n` next match, `N` previous (`?` searches backward) |
| `g` / `G` | jump to start / end (`G` also shows the total line count) |
| `F` | follow the end like `tail -f` (Ctrl-C to stop) |
| `v` | open the file in your editor ($EDITOR, e.g. nano) at this position |
| `-N` | toggle line numbers |
| `q` | quit |

`/search` then `n` is the workhorse: `less /var/log/syslog`, `/sshd`, Enter, then `n n n` hops through every sshd line. `less` also reads compressed files transparently.

## head and tail: the ends

```bash
head -n 5 sales.log
tail -n 5 sales.log
```

```text
2026-12-01 london keyboard 2 49.99
2026-12-01 paris mouse 1 24.50
2026-12-02 berlin keyboard 3 149.97
2026-12-02 london monitor 1 199.00
2026-12-03 berlin mouse 4 98.00
```

Both default to ten lines; `head -5` / `tail -5` (no `n`) do the same and appear everywhere; `head -c 100` takes bytes instead of lines. The flag that made tail famous is `-f` (*follow*): it does not exit but keeps printing new lines as they arrive — the canonical way to watch a log while you reproduce a problem in another window:

```bash
tail -f /var/log/syslog
```

```text
Dec  8 09:12:01 my-labbox CRON[4511]: (root) CMD (debian-sa1 1 1)
Dec  8 09:15:44 my-labbox kernel: [8820.114] wlan0: authenticated
```

Ctrl-C stops it. `tail -F` (capital) additionally copes with the file being rotated — recreated under the same name — which matters for real log watching. `tail -f file1 file2` follows both, labelling each line with its source.

## wc and nl: count and number

`wc` prints lines, words, bytes in that order; `wc -l` is what you almost always want, usually at the end of a pipeline:

```bash
wc sales.log
grep london sales.log | wc -l
nl -ba script.sh | sed -n '1,3p'
```

```text
 6 30 222 sales.log
2
     1  #!/bin/bash
     2  set -euo pipefail
     3  log() {
```

`nl` is `cat -n` with opinions: by default it numbers only non-empty lines; `-ba` numbers *all* lines (body = all), which is what you want when discussing "line 42 of this script". Piping `nl -ba file | sed -n '40,50p'` shows lines 40–50 with their numbers — a snippet you can cite unambiguously.

:::help
Which one when? Glance at a small file → `cat`. Explore or search anything long → `less`. First/last few lines → `head`/`tail`. Watch a growing log → `tail -f`. Count things → `wc -l`. Cite line numbers → `nl -ba`. All six are standard on every server you will ever SSH into.
:::

:::exercise Log surgery
Using /var/log/syslog (or any log on your system): count its lines, show the last 20, search it inside less for "error" case-insensitively, and start a `tail -f` that you then stop with Ctrl-C.

```bash exercise
# 1. count lines  2. last 20 lines  3. search 'error' in less  4. follow live
wc -l /var/log/syslog
```

```bash solution
wc -l /var/log/syslog
tail -n 20 /var/log/syslog
less -i /var/log/syslog        # then /error, n to repeat, q to quit
tail -f /var/log/syslog        # Ctrl-C to stop
```
:::

:::quiz
? Which tool lets you page through a long file and search inside it?
- cat
+ less
- head
- wc
> less shows one screen at a time and supports /pattern search, n for the next match.

? What does `tail -f /var/log/syslog` do?
- Prints the first ten lines
+ Prints the end of the file, then keeps printing new lines as they arrive
- Follows symlinks only
- Reverses the file
> -f follows the growing file until you press Ctrl-C; use -F to survive log rotation.

? What does `grep london sales.log | wc -l` output for a file with 2 matching lines?
- 2 and the filename
+ 2
- 222
- Nothing — wc needs a file argument
> wc reads stdin happily; with `-l` it counts just lines, and piped input has no filename to print.

? How does `nl -ba` differ from `cat -n`?
- It is faster
+ It numbers all lines including blanks, with formatted gutters — while plain `nl` skips empty lines
- It only works on scripts
- It numbers bytes, not lines
> Without -ba, nl numbers only non-empty lines; cat -n always numbers everything.
:::

:::checklist
- I can dump, join and feed files with `cat`, and know when a long file needs `less` instead
- I can navigate less: page, `/search`, `n`/`N`, `G` to the end, `q` to quit, `v` to edit
- I can grab the ends of files with `head`/`tail` and follow a live log with `tail -f`
- I can count lines, words and bytes with `wc`, including at the end of a pipeline
- I can produce numbered output with `nl -ba` for citing specific lines
:::

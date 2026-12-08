---
title: How does grep actually work — including the regex part?
summary: grep prints every line matching a pattern. Learn the flags that matter, the difference between basic and extended regex, and the anchors, quantifiers and classes that make patterns precise.
nodes: grep
---

`grep` prints every line of its input that matches a pattern. That one sentence covers it — the skill is in the flags and the pattern language. It reads files or (far more often) stdin, which is why it sits in the middle of so many pipelines:

```bash
grep keyboard sales.log
ps aux | grep nginx
```

```text
2026-12-01 london keyboard 2 49.99
2026-12-02 berlin keyboard 3 149.97
2026-12-03 paris keyboard 1 49.99
```

## The flags you will use daily

| flag | effect |
|---|---|
| `-i` | case-insensitive |
| `-v` | invert — print lines that do *not* match |
| `-n` | prefix each match with its line number |
| `-c` | count matching lines instead of printing them |
| `-r` | recurse into directories (often written `-rn`) |
| `-l` | list only the *names* of files containing a match |
| `-w` | match whole words only |
| `-E` | extended regex (or `egrep`, its historical alias) |
| `-A 3` / `-B 2` / `-C 3` | 3 lines After / 2 Before / 3 lines of Context around each match |

```bash
grep -in london sales.log
grep -rn "Port" /etc/ssh/ | head -2
```

```text
1:2026-12-01 london keyboard 2 49.99
4:2026-12-02 london monitor 1 199.00
```

```text
/etc/ssh/sshd_config:15:#Port 22
/etc/ssh/sshd_config:56:#GatewayPorts no
```

`-w` earns its keep with short words: `grep -w "in" file` does not match `print` or `into`. The context flags are how you read logs: `grep -B 2 -A 5 "panic" /var/log/syslog` shows what led up to each panic and what followed. Two combos to know cold: `grep -rl "TODO" .` lists which files still have TODOs, and `grep -v "^#" sshd_config | grep -v "^$"` skips comment and blank lines to show effective config.

:::note
GNU `grep -r` skips nothing — tame a big tree with `--exclude-dir=node_modules` or `--include="*.py"`. ripgrep (`rg`), if installed, is faster with such defaults built in, but plain `grep` is on every server.
:::

## Regex basics

Without `-E`, grep uses **basic regular expressions** (BRE), where `+`, `?`, `|` and `( )` lose their special meaning unless backslash-escaped. With `grep -E` (extended, ERE) they work as expected — so prefer `-E` and skip the escaping headaches:

```bash
grep -E "london|paris" sales.log
```

The building blocks:

| pattern | matches |
|---|---|
| `^start` / `end$` | the beginning / end of a line |
| `.` | any single character |
| `*` | zero or more of the *preceding* item |
| `+` / `?` | one or more / optional (`-E` only) |
| `[aeiou]` | any one character from the set; `[^0-9]` = any *except* digits |
| `[a-z0-9]` | a range; `{3,5}` repeats the previous item 3–5 times |

Two beginner traps worth memorising. First, `*` does not mean "any string" — that is `.*` (dot = any char, star = many of it); `grep "l.*n"` matches lines with an *l*, then anything, then *n*. Second, `^` and `$` anchor whole lines, so `^2026-12-03` finds lines *starting* with that date, not matches anywhere mid-line:

```bash
grep -E "^2026-12-03" sales.log          # sales from Dec 3 only
grep -oE "[0-9]{1,3}(\.[0-9]{1,3}){3}" /var/log/syslog | head -2
```

```text
2026-12-03 berlin mouse 4 98.00
2026-12-03 paris keyboard 1 49.99
```

```text
127.0.0.1
203.0.113.42
```

That last one extracts IP addresses, and nothing else — `grep -o` prints only the matched part, one per line, and is the best microscope for debugging a pattern you are building.

## egrep, fgrep and friends

`egrep` is the old name for `grep -E`; `fgrep` for `grep -F` (fixed strings — no regex at all, ideal when your pattern is full of dots and stars that should be taken literally, like `192.168.0.*`). Both aliases still work but are deprecated in favour of the flags; scripts increasingly standardise on `grep -E` and `grep -F`.

:::help
Debugging regexes: build them the way you build pipelines — start with a literal word, check the matches, add one piece (`^`, then a class, then a quantifier), re-checking each time with `grep -o` so you see exactly what matched.
:::

:::exercise IP extractor
Count how many lines of a log contain IP addresses, then list the distinct addresses with a count of how often each appears, biggest first.

```bash exercise
# an IPv4 looks like digits and dots: [0-9]{1,3}(\.[0-9]{1,3}){3}
grep -oE "" /var/log/syslog | head
```

```bash solution
grep -cE "[0-9]{1,3}(\.[0-9]{1,3}){3}" /var/log/syslog
grep -oE "[0-9]{1,3}(\.[0-9]{1,3}){3}" /var/log/syslog | sort | uniq -c | sort -rn | head
```
:::

:::quiz
? What does `grep -v error logfile` show?
- Only lines containing error, verbosely
+ Every line that does NOT contain error
- The error lines numbered
- Lines with error in reverse order
> `-v` inverts the match, printing non-matching lines — the standard way to filter noise out.

? In an extended regex, what does `.*` match?
- A literal dot followed by a star
+ Any sequence of characters (including none)
- Exactly one character
- Whitespace only
> `.` is any character and `*` means zero or more of it — together, "anything".

? Why does `grep -E` often beat plain grep for patterns?
+ In basic regex, `+`, `?`, `|` and parentheses must be backslash-escaped; `-E` uses them directly
- -E is faster
- -E searches binary files too
- There is no difference
> Extended regex treats the metacharacters normally; plain grep needs `\+`, `\|` and friends, which is easy to get wrong.

? What does `grep -rl "TODO" .` output?
- Every TODO line with line numbers
+ Just the paths of files containing TODO, searching the current directory recursively
- The count of TODOs per file
- Nothing; -r needs an absolute path
> `-r` recurses, `-l` suppresses the matching lines and lists filenames only.
:::

:::checklist
- I can grep files and pipelines, and combine `-i`, `-v`, `-n`, `-c`, `-r` and `-l`
- I can show surrounding lines with `-A`, `-B` and `-C` when reading logs
- I can write extended regexes with anchors (`^` `$`), `.`, `*`, `+`, `?`, character classes and `{n,m}`
- I know `*` alone is not "any string" and that `.*` is
- I can choose `-F` for literal patterns and `-w` for whole words, and debug with `grep -o`
:::

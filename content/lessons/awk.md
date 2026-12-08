---
title: How does awk turn columns into answers?
summary: awk reads lines as fields and runs a tiny program over them — print a column, filter rows, even sum values. It goes everywhere cut cannot, and one pattern-action model explains all of it.
nodes: awk
---

`awk` splits every input line into fields on whitespace and runs a mini-program over them: `$1` is the first field, `$2` the second, `$NF` the last, and the whole line is `$0`. Nearly every awk one-liner fits one shape — *for every line, print field one*:

```bash
awk '{print $1}' sales.log
```

```text
2026-12-01
2026-12-01
2026-12-02
```

It is the natural upgrade from `cut`: awk's default splitting collapses runs of spaces and tabs, so `ps aux | awk '{print $1}'` just works, no `tr -s` needed.

## Fields, separators and the useful variables

`-F` changes the field separator, the same job as cut's `-d`. A comma between fields prints them separated by a space; `print $1 $7` would smash them together:

```bash
awk -F: '{print $1, $7}' /etc/passwd | head -3
```

```text
root /bin/bash
daemon /usr/sbin/nologin
bin /usr/sbin/nologin
```

The built-in variables you will actually use: `NR` (current line number), `NF` (number of fields in the current line), `$NF` (the *value* of the last field), `$(NF-1)` (second-to-last).

```bash
awk '{print NR": "$NF}' sales.log | head -3
```

```text
1: 49.99
2: 24.50
3: 149.97
```

## Patterns and actions

The full model is `awk 'pattern { action }'`: the action runs for every line where the pattern is true. Missing pattern means "every line"; missing action means "print the line". Patterns are conditions on fields, line numbers or both — the third command below is a genuine data-validation trick, reporting the numbers of any lines that do not have five fields:

```bash
awk '$2 == "london"' sales.log
awk '$4 > 2 {print $3}' sales.log
awk 'NF != 5 {print "bad line", NR}' sales.log
```

```text
2026-12-01 london keyboard 2 49.99
2026-12-02 london monitor 1 199.00
```

```text
mouse
```

## Tiny computations

awk understands numbers and variables without ceremony — variables start empty (as 0), so *sum a column* is one line. `END` is a special pattern whose action runs *once, after all input* (there is a matching `BEGIN` for setup, mostly `BEGIN {FS=":"}`):

```bash
awk '{sum += $5} END {print sum}' sales.log
awk '$2 == "berlin" {sum += $5} END {print "berlin total:", sum}' sales.log
```

```text
571.45
berlin total: 247.97
```

Counting occurrences per key does the `sort | uniq -c` job in one process — `count[$2]++` uses the city name as an array index and increments it:

```bash
awk '{count[$2]++} END {for (city in count) print count[city], city}' sales.log
```

```text
2 london
2 paris
2 berlin
```

## When awk beats cut

- **Ragged whitespace** — awk splits on runs of any whitespace; cut needs a pre-squeezed `tr -s`.
- **The last fields** — `$NF` and `$(NF-1)` work no matter how many columns exist; cut needs hard-coded numbers.
- **Conditions** — `awk '$3 == "mouse"'` filters rows *and* picks columns in one pass; cut cannot filter at all.
- **Any math** — sums, averages, min/max, counts; cut only copies text.

The trade-off is more syntax, and cut starts faster on huge fixed-format files. A pragmatic rule: `cut` for simple known columns, `awk` the moment a condition or a sum appears, `grep` for pure line matching — and a real script once the logic outgrows a handful of lines.

:::note
awk is a full programming language — string functions (`length`, `substr`, `gsub`), `if`/`else`, formatted `printf`. Everything here is POSIX awk, present on every Linux server; bigger programs live in `.awk` files run with `awk -f script.awk data`.
:::

:::exercise Revenue report
From `sales.log` (date, city, item, quantity, price): print each city with its total revenue, sorted highest first; and print how many sales had quantity above 1.

```bash exercise
# revenue per line is field4 * field5
awk '' sales.log
```

```bash solution
awk '{rev[$2] += $4 * $5} END {for (c in rev) print rev[c], c}' sales.log | sort -rn
awk '$4 > 1 {n++} END {print n}' sales.log
```
:::

:::quiz
? What does `awk '{print $2}' sales.log` print?
- The second line of the file
+ The second whitespace-separated field of every line
- The last field of every line
- Field two of lines matching a pattern
> awk splits each line on whitespace; `$2` is the second field, printed for every line by default.

? In awk, what does `END {print sum}` do?
- Prints sum at the end of every line
+ Runs once after all input has been read, printing the accumulated total
- Terminates the program
- Prints the last field
> `END` is a special pattern whose action executes after the final line — where accumulated totals get printed.

? What does `awk -F: '{print $1}' /etc/passwd` output?
+ The username (first colon-separated field) of each line
- The first character of each line
- The whole line
- The home directory
> `-F:` sets the field separator to colon, so `$1` is the username.

? Why does awk handle `ps aux` output better than cut?
+ awk treats runs of spaces and tabs as one separator, while cut sees empty fields between repeated delimiters
- awk sorts the columns first
- cut cannot read process tables
- awk prints headers automatically
> Default awk splitting collapses whitespace, which is exactly the padding `ps aux` produces.
:::

:::checklist
- I can print chosen fields with `awk '{print $1}'`, including `$NF` and `$(NF-1)`
- I can change the field separator with `-F` and filter lines with pattern–action pairs
- I can accumulate and report values in `END`, such as summing a column
- I can decide between cut, grep and awk for a given text-processing job
:::

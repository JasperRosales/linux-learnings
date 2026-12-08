---
title: How do I slice fixed columns out of text — cut, tr and paste?
summary: cut extracts delimited or fixed columns, tr rewrites or deletes characters, paste merges lines side by side. Three tiny tools that finish most text-processing jobs in one pipeline.
nodes: cut | tr | paste
---

Where `grep` selects *lines*, `cut` selects *columns* within each line. Combined with `tr` — which translates, squeezes or deletes characters — and `paste`, which merges streams side by side, you can reshape a lot of data without a script.

## cut: pull out fields or characters

The workhorse form cuts a delimiter-separated file into fields. `-d` sets the delimiter (any single character; here the colon of `/etc/passwd`), and `-f` lists the field numbers — one, a range (`-f2-4`), open-ended (`-f3-`), or a comma list (`-f1,7`):

```bash
cut -d: -f1 /etc/passwd | head -3
cut -d: -f1,7 /etc/passwd | head -3
```

```text
root
daemon
bin
```

```text
root:/bin/bash
daemon:/usr/sbin/nologin
bin:/usr/sbin/nologin
```

The alternative mode, `-c`, cuts fixed character positions, useful for logs with a rigid layout:

```bash
date | cut -c1-10
cut -d' ' -f3 sales.log | sort | uniq -c
```

```text
Mon Dec  8
   3 keyboard
   2 mouse
   1 monitor
```

:::warning
cut's weakness is *ragged* data: consecutive delimiters count as an empty field, so in `a,,c` field 2 is empty and field 3 is `c` — a single `-d,` cannot skip double delimiters, and there is no way to treat runs of whitespace as one separator. The moment columns shift or delimiters double up, reach for `awk` (a later lesson).
:::

## tr: translate, delete, squeeze

`tr` works on *characters*, reads stdin only (never a filename argument), and has three jobs. **Translate** one set into another — the classic being uppercasing — and **delete** every character in a set with `-d`:

```bash
echo "london" | tr a-z A-Z
echo "call +44 (0)20 7946 0958" | tr -d ' ()-'
```

```text
LONDON
call+4402079460958
```

**Squeeze** repeats into one with `-s` — the fix for ugly columnated output. The last line below is a beloved trick: `ps aux` pads its columns with unpredictable runs of spaces, so `tr -s ' '` normalises them into single spaces, letting plain `cut` work after all:

```bash
echo "a    b    c" | tr -s ' '
ps aux | tr -s ' ' | cut -d' ' -f1,3,11 | head -2
```

```text
a b c
USER %CPU COMMAND
root   0.0 /sbin/init
```

Sets can use ranges (`a-z`, `0-9`) and classes (`[:upper:]`, `[:digit:]`, `[:space:]`) — `tr -cd '[:print:]'` strips every non-printable byte from a file, a quick binary-noise cleaner.

## paste: merge lines side by side

`paste` is the opposite of cut: it joins files (or streams) column-wise, by default with a tab (`-d` changes the join delimiter, exactly like cut's):

```bash
paste cities.txt codes.txt
paste -d, cities.txt codes.txt
```

```text
london	LDN
paris	PAR
berlin	BER
```

```text
london,LDN
paris,PAR
berlin,BER
```

A slick standalone use: `paste -sd, file` merges *all lines of one file into one comma-separated line* (`-s` = serial mode) — instant CSV from a list.

:::note
Related tools worth a glance later: `join` merges two files on a shared *key* field (a real relational join, but both files must be sorted on it), and `split` chops a big file into numbered chunks. cut, tr and paste cover the simple cases.
:::

:::exercise Reshape /etc/passwd
Print username and shell for everyone whose shell is /bin/bash (hint: grep then cut), then print the same usernames uppercased.

```bash exercise
# columns in /etc/passwd are colon-separated; field 7 is the login shell
grep bash /etc/passwd
```

```bash solution
grep '/bin/bash' /etc/passwd | cut -d: -f1,7
grep '/bin/bash' /etc/passwd | cut -d: -f1 | tr 'a-z' 'A-Z'
```
:::

:::quiz
? What does `cut -d, -f2 file.csv` print?
- The second line of the file
+ The second comma-separated field of every line
- Everything except the first two fields
- Only lines containing two commas
> `-d,` sets the delimiter and `-f2` selects field 2 from each line.

? Why pipe `ps aux` through `tr -s ' '` before cut?
+ tr squeezes the variable runs of spaces into single spaces so cut's field splitting is reliable
- tr sorts the columns
- cut cannot read process output
- cut requires uppercase input
> With ragged spacing, cut sees empty fields between multiple delimiters; `tr -s ' '` normalises them first.

? What does `echo hello | tr -d l` print?
+ `heo`
- `hell`
- `hello`
- An error, tr needs two sets
> `-d` deletes every occurrence of each character in the set — both l's disappear.

? What does `paste -sd, list.txt` do?
+ Joins all lines of list.txt into one line separated by commas
- Puts each line of list.txt into its own column of a table
- Deletes commas from list.txt
- Pastes list.txt twice
> `-s` (serial) processes the whole file as one record and `-d,` sets the join character.
:::

:::checklist
- I can extract fields with `cut -d -f` and fixed positions with `cut -c`
- I know cut's limits with doubled delimiters and whitespace, and when to switch to awk
- I can use `tr` to translate (`a-z A-Z`), delete (`-d`) and squeeze (`-s`) characters
- I can normalise padded columns with `tr -s ' '` before cutting
- I can merge files line-by-line with `paste`, and flatten a file with `paste -sd,`
:::

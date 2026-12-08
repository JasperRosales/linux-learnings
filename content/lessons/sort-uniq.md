---
title: How do I sort, deduplicate and count lines?
summary: sort orders text any way you need — numerically, by column, reversed, uniquely — and uniq counts adjacent duplicates. Together they form the single most reused pipeline in Unix.
nodes: sort | uniq
---

`sort` orders lines, with enough flags to handle numbers, columns and field separators. `uniq` removes or counts *adjacent* duplicate lines — which is why it almost always appears right after a sort. Together they give you the classic pattern for "how many of each thing":

```bash
cut -d' ' -f3 sales.log | sort | uniq -c
```

```text
   3 keyboard
   2 mouse
   1 monitor
```

Three stages, no script: extract the item column, sort so duplicates are adjacent, then let `uniq -c` count each run.

## sort's everyday flags

| flag | effect |
|---|---|
| (none) | sort lines lexicographically |
| `-n` | numeric (9 before 10 — lexical would put `10` first) |
| `-r` | reverse |
| `-u` | unique — drop duplicates while sorting |
| `-k 2` | sort by the 2nd *field* (whitespace-separated by default) |
| `-t ,` | use `,` as the field separator instead of whitespace |
| `-h` | human-readable numbers: sorts `1K < 8M < 2G` correctly |
| `-R` | random order |

```bash
sort sales.log                # by date, then the rest of each line
sort -rn -k4 sales.log        # by quantity (column 4), highest first
sort -t: -k3 -n /etc/passwd   # by numeric UID, colon-separated
```

The third is a real pattern: `/etc/passwd` is colon-separated, so `-t:` with `-k3 -n` sorts by user ID — the fastest way to see the account numbering on a system. Why `-n` matters:

```bash
printf "10\n9\n2\n" | sort
printf "10\n9\n2\n" | sort -n
```

```text
10
2
9
```

```text
2
9
10
```

Lexical comparison is character by character, so "10" sorts before "9". And `-h` is a must with `du -h` or `ls -lh` output, where sizes carry `K`/`M`/`G` suffixes that plain `-n` cannot parse.

## uniq: adjacent duplicates only

The key constraint: `uniq` only compares **neighbouring** lines, so on unsorted input it does almost nothing — `sort | uniq` is a reflex, not a choice. Its flags: `-c` prefixes each line with its run length, `-d` prints only lines that were duplicated, `-D` prints *all* copies of the duplicates, `-u` only lines that appeared exactly once, `-i` ignores case.

## The counting pipeline

"Show me the top N of something" is the pattern you will type for the rest of your life. Each stage has one job: cut pulls the city column, sort groups equal values, `uniq -c` counts the groups, `sort -rn` puts the biggest count first — add `head -10` and you have a top-ten list:

```bash
cut -d' ' -f2 sales.log | sort | uniq -c | sort -rn
tail -1000 /var/log/nginx/access.log | awk '{print $1}' | sort | uniq -c | sort -rn | head
```

```text
   2 berlin
   2 london
   2 paris
```

```text
    512 203.0.113.42
     88 198.51.100.7
```

The second pipeline is a verbatim real-world example — "which IPs hit my site most", often step one when investigating a traffic spike.

:::note
GNU sort spills to temporary files when input exceeds available memory (`-S` tunes the buffer), then merges the runs — so sorting a multi-gigabyte log on a small VM works, slowly, without swapping. For set operations between two *sorted* files, look up `comm` and `join`.
:::

:::exercise Top items
From `sales.log` (date city item quantity price), produce the items ranked by total quantity sold. For extra credit, restrict it to one city.

```bash exercise
cut -d' ' -f3,4 sales.log
```

```bash solution
cut -d' ' -f3,4 sales.log | sort | uniq -c | sort -rn
# or, summing quantities per item (awk is covered in a later lesson):
awk '{q[$3]+=$4} END {for (i in q) print q[i], i}' sales.log | sort -rn
```
:::

:::quiz
? Why must uniq usually be preceded by sort?
+ uniq only removes or counts *adjacent* duplicates, so equal lines must be grouped first
- sort converts the file to a format uniq understands
- uniq cannot read a file directly
- Both must run in the same pipeline or uniq fails
> uniq compares each line only to its neighbour; unsorted input leaves duplicates scattered.

? What does `sort -rn -k2` do to whitespace-separated data?
- Sorts by column 2, lexicographically, in reverse
+ Sorts numerically by the second field, highest value first
- Removes duplicates from column 2
- Sorts by the last field, reversed
> `-n` = numeric, `-r` = reverse, `-k2` = key is field 2. Fields split on whitespace unless `-t` sets a separator.

? What does this print? `printf "10\n9\n" | sort`
- 9 then 10
+ 10 then 9
- Nothing, sort needs a file
- 9, 10 with a warning
> Lexical comparison sees "1" before "9", so "10" sorts first — the reason `-n` exists.

? What does `uniq -d` show?
+ Only lines that appeared at least twice (once each)
- All lines with a count prefix
- Only lines appearing exactly once
- Deleted lines
> `-d` filters to the duplicated lines themselves; `-c` shows counts, `-u` the unique ones.
:::

:::checklist
- I can sort numerically, in reverse, and by a chosen field with `-n`, `-r`, `-k`, `-t`
- I know when to use `-h` (human sizes) and why lexical sort puts 10 before 9
- I can deduplicate with `sort -u` or `sort | uniq`, and list duplicates with `uniq -d`
- I can build the `sort | uniq -c | sort -rn` pipeline to rank and count occurrences
:::

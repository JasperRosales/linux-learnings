---
title: How do I find that file?
summary: find searches live by any property — name, size, age, type — and can act on results with -exec. locate answers instantly from a prebuilt index. Here is when to use which, and how xargs fits in.
nodes: Basic Commands | Working with Files
---

Two tools cover file hunting, solving opposite problems. `find` walks the filesystem *right now* and can filter on anything — name, size, age, type, permissions — and then *act* on what it finds. `locate` queries a prebuilt index and answers in milliseconds, but only knows files that existed when the index was last updated.

## find: filter by anything

`find <where> <tests> <actions>` — a starting directory, optional tests, and it prints every matching path beneath:

```bash
find /var/log -name "*.gz"
find . -type f -name "*.conf"
```

```text
/var/log/apt/history.2.gz
/var/log/unattended-upgrades/unattended-upgrades-dpkg.log.4.gz
```

The most-used tests:

| test | matches |
|---|---|
| `-name "*.log"` | name against a shell glob (case-sensitive) |
| `-iname "*.JPG"` | same, case-insensitive |
| `-type f` / `-type d` / `-type l` | files / directories / symlinks |
| `-size +100M` | larger than 100 MB (`-100k` = smaller than 100 KB) |
| `-mtime -7` | modified in the last 7 days (`+7` older than) |
| `-user www-data` | owned by that user |
| `-perm 644` | exact numeric mode |

Tests combine with implicit AND, or explicit `-a`, `-o` and `!` (not):

```bash
find . -type f -name "*.log" -size +10M -mtime -7
find /var/www -name "*.tmp" -o -name "*.bak"
```

The first reads naturally: *regular files*, *named `*.log`*, *over 10 MB*, *touched this week* — good for finding what is eating your disk. Time options come in pairs: `-mtime`/`-mmin` count days/minutes since the content was *modified*; `-ctime`, `-atime` and their `-cmin`/`-amin` siblings track inode-change and access time.

## Acting on results: -exec and xargs

`-exec` runs a command per match, with `{}` standing in for the path and `\;` ending it. Use `+` instead of `\;` to batch many matches into as few invocations as possible:

```bash
find . -name "*.sh" -exec chmod +x {} \;
find /var/www -name "*.php" -exec grep -l "eval(" {} +
find . -name "*.tmp" -print0 | xargs -0 rm -f
```

The last form hands the list to `xargs`, which batches too and adds safety: `-print0` terminates each path with a null byte instead of a newline, and `xargs -0` reads that format — the only fully safe pairing when filenames might contain spaces or newlines.

:::warning
`find` paths fed to `rm` are irreversible. Run the `find` alone first, eyeball the list, then append `-exec rm {} +` (or `| xargs rm`). The same caution applies to `xargs rm`.
:::

## locate: instant answers from an index

`locate` searches a database built nightly by `updatedb` (systemd timer `plocate-updatedb.timer`, or cron on older systems):

```bash
sudo apt install plocate
locate -i nginx.conf | head -3
```

```text
/etc/nginx/nginx.conf
/etc/nginx/nginx.conf.dpkg-dist
```

`-i` ignores case; patterns match against whole paths by default. The catch: results are stale for anything created after the last index run — refresh with `sudo updatedb` (also needed after mounting a big new disk). locate respects permissions and is dramatically faster than find for name lookups on huge trees.

:::help
Rule of thumb: reaching for a file **by name**, especially system-wide or often → `locate`. Filtering by **properties** (size, age, type) or **acting** on matches → `find`. In a known directory, tab-completion still beats both.
:::

:::exercise Disk cleanup candidates
Find every regular file over 50 MB under your home directory, modified in the last 30 days, with human-readable sizes, biggest first. Then list all `.bak` files under /tmp without deleting anything.

```bash exercise
# hints: find with -type, -size, -mtime; pipe to du and sort for sizes
find ~ -type f
```

```bash solution
find ~ -type f -size +50M -mtime -30 -exec du -h {} + | sort -rh | head
find /tmp -type f -name "*.bak"
```
:::

:::quiz
? What does `find . -type d -name test` list?
- All files named test anywhere on the system
+ Directories named test under the current directory
- Everything containing the text "test"
- Directories named test only in .
> `-type d` restricts to directories and `.` starts the search below the current directory.

? What does `-mtime -7` match?
- Files modified exactly 7 days ago
+ Files modified within the last 7 days
- Files older than 7 days
- Files modified at 7 o'clock
> A leading `-` means "less than", so younger than 7 days; `+7` would mean older.

? Why pair `find -print0` with `xargs -0`?
- It sorts the results
+ Filenames may contain spaces or newlines; null bytes are the only unambiguous separator
- It is faster than using -exec
- xargs requires null input in all cases
> Plain text splitting breaks on whitespace in names; the null-byte pairing handles every legal filename.

? When does locate find a file created an hour ago?
+ Only after the index is refreshed (automatically, or by sudo updatedb)
- Immediately, locate watches the filesystem
- Never — locate only sees files older than a week
- When you pass the -fresh flag
> locate queries the updatedb database, rebuilt on a timer; new files appear after the next run or a manual updatedb.
:::

:::checklist
- I can search by name, type, size, age and owner with `find`, including `-iname` and `+`/`-` prefixes
- I can act on results with `-exec ... {} \;` and the batching `+` form
- I can pipe find output to `xargs` safely using `-print0 | xargs -0`
- I can use `locate` and explain when its answers are stale, and refresh with `updatedb`
- I check find output before running destructive commands on it
:::

---
title: How do I bundle and compress files with tar and gzip?
summary: tar does not compress, gzip does not bundle — they work together. Learn the tar flags everyone actually uses, the gzip/gunzip/zcat trio, and a quick look at zip for exchanging with other systems.
nodes: Archiving and Compressing
---

Two ideas get mixed up in every tutorial: **archiving** bundles many files into one stream, preserving permissions and directory structure; **compression** shrinks a stream. On Linux, `tar` does the bundling, `gzip` (or `xz`, `zstd`) the shrinking, and `tar` chains them for you. Remember that and the flag soup becomes logical. ("tar" = *tape archive* — it dates from backups to magnetic tape, hence its stream design and the name "tarball" for `.tar` files.)

## tar in four letter-combos

99% of tar usage is one of four patterns:

| command | does |
|---|---|
| `tar cvf archive.tar dir/` | **c**reate archive from dir, **v**erbose, into **f**ile |
| `tar xvf archive.tar` | e**x**tract, verbose, from file |
| `tar czvf archive.tar.gz dir/` | create **+ gz**ip-compress in one step |
| `tar xzvf archive.tar.gz` | extract a gzipped archive |

Letters: `c` create, `x` extract, `t` list, `v` verbose, `f` file (must be followed by the filename), `z` filter through gzip.

```bash
tar czvf backup.tar.gz sales.log data/
```

```text
sales.log
data/
data/customers.csv
```

Always **list before extracting** an unfamiliar archive (`tar tzvf backup.tar.gz`) — a badly-built tarball can splatter files into your current directory instead of into a folder.

## The -C flag: extract somewhere else

`tar` extracts relative to your current directory; `-C` picks a destination. Less obviously, `-C` also changes directory *mid-command* when creating:

```bash
tar xzvf backup.tar.gz -C /tmp/restore
tar czvf web-backup.tar.gz -C /var/www html
```

The second archives `html` as if you had first `cd`'d to `/var/www`, so the archive contains `html/...` rather than `var/www/html/...` — how you avoid baking absolute paths into backups.

:::warning
Old tutorials archive absolute paths like `/var/www`; modern tar strips the leading `/` with a warning. Building archives with relative paths via `-C` is cleaner and safer either way.
:::

## gzip, gunzip and zcat

`gzip` compresses a single file **in place**, replacing it:

```bash
gzip big.log
ls -lh big.log*
```

```text
-rw-r--r-- 1 asper asper 4.2M Dec  7 09:00 big.log.gz
```

The original is gone — you traded it for `big.log.gz` (`gzip -k` keeps it; `-9` is maximum compression). The companions:

```bash
gunzip big.log.gz            # restore the original file
zcat big.log.gz | wc -l      # read compressed content without decompressing to disk
zcat /var/log/syslog.2.gz | grep -i error | head -2
```

```text
Dec  7 04:31:19 my-labbox kernel: [32410.882] usb 1-1: reset high-speed USB device
Dec  7 05:15:44 my-labbox systemd[1]: Starting Daily apt upgrade and clean activities...
```

`zcat` is the gem: decompressed contents straight to stdout, so it slides into pipelines. `zgrep`, `zless` and `zdiff` work the same way on compressed files — perfect for the rotated `*.gz` logs under `/var/log`.

## zip: the exchange format

`zip`/`unzip` (`sudo apt install zip unzip` if missing) matter mainly when sending archives to Windows or macOS users. The shape differs from tar — target name first, then contents:

```bash
zip -r project.zip data/ sales.log
unzip project.zip -d /tmp/staging
```

```text
  adding: data/ (stored 0%)
  adding: data/customers.csv (deflated 62%)
  adding: sales.log (deflated 71%)
```

`-r` is recursive, `-d` picks the destination. Unlike `gzip`, zip leaves the original files untouched — and compresses each file individually, which is convenient but slightly larger than tar+gzip.

:::help
Which compressor? `tar czf` (gzip) is the safe universal choice. `tar cJf file.tar.xz` compresses much smaller but slower; `tar --zstd -cf file.tar.zst` is fast and increasingly the modern default. A bare server cannot read `.zip` without installing `unzip`.
:::

:::exercise Round-trip a backup
Create a directory with a couple of files, tar+gzip it, list the archive's contents without extracting, extract into a fresh directory, and verify it matches.

```bash exercise
mkdir -p demo/subdir && echo one > demo/a.txt && echo two > demo/subdir/b.txt
# create archive, list it, extract to /tmp/demo-out, diff against the original
```

```bash solution
mkdir -p demo/subdir && echo one > demo/a.txt && echo two > demo/subdir/b.txt
tar czvf demo.tar.gz demo
tar tzvf demo.tar.gz
mkdir -p /tmp/demo-out && tar xzvf demo.tar.gz -C /tmp/demo-out
diff -r demo /tmp/demo-out/demo && echo "identical"
```
:::

:::quiz
? What does tar actually do by itself?
- Compresses files using gzip
+ Bundles many files into one archive stream, without compressing
- Encrypts archives
- Splits large files into parts
> tar is purely an archiver; the `z` flag simply pipes the stream through gzip on the way.

? Which tar command extracts an archive into /opt/data?
- `tar xzvf archive.tar.gz /opt/data`
+ `tar xzvf archive.tar.gz -C /opt/data`
- `tar czvf archive.tar.gz -C /opt/data`
- `cd /opt/data; tar xzvf ../archive.tar.gz -C .`
> `-C` changes tar's working directory; for extraction it selects the destination.

? What does `zcat file.gz` do?
- Prints the raw (still-compressed) bytes
+ Prints the decompressed contents to stdout, without touching the file
- Recompresses the file
- Converts it to zip
> zcat is gzip decompression piped to stdout, perfect inside pipelines.

? After `gzip notes.md`, what exists on disk?
- notes.md, plus a copy notes.md.gz
+ Only notes.md.gz — the original was replaced
- notes.md.zst
- Nothing, gzip refuses single files
> By default gzip compresses in place and removes the original; use `gzip -k` to keep it.
:::

:::checklist
- I can explain the difference between archiving (tar) and compressing (gzip)
- I can create and extract archives with `cvf`/`xvf` and compressed ones with `czvf`/`xzvf`
- I can list an archive with `t` and extract into a chosen directory with `-C`
- I can use `gzip`, `gunzip` and `zcat`, knowing gzip replaces the original
- I can create and unpack zip archives for cross-platform exchange
:::

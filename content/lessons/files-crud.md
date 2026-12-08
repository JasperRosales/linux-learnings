---
title: Creating, copying, moving and deleting files
summary: touch, mkdir, rm, cp, mv, file and cat — the daily toolkit for making, moving and removing files and directories.
nodes: Creating & Deleting Files / Dirs | Moving Files / Directories | Copying and Renaming
---

Files are just named sequences of bytes. The filesystem gives them names (paths), permissions, timestamps and an owner. These commands are how you create, inspect, copy, move and destroy them.

## Creating files and directories

```bash
touch notes.txt
```

creates an empty file (or updates the timestamp on an existing one). For directories:

```bash
mkdir project
mkdir -p project/src/tests
```

- `-p` creates parent directories as needed; without it, `mkdir a/b` fails if `a` does not exist.
- `mkdir -p` is idempotent — running it twice does nothing the second time.

## Inspecting what you have

```bash
file notes.txt
```

```text
notes.txt: empty
```

```bash
echo "first line" > notes.txt
echo "second line" >> notes.txt
cat notes.txt
```

```text
first line
second line
```

- `>` redirects output to a file, **overwriting** it.
- `>>` appends.
- `cat` concatenates and prints — for small files it is a quick viewer.

## Copying

```bash
cp notes.txt notes-backup.txt
cp -r project project-backup
```

- `cp src dst` copies one file to another name or into a directory.
- `-r` (recursive) copies directories and everything inside them.
- `-p` preserves timestamps and permissions; `-u` only copies if the source is newer.

```bash
cp -r project/ /tmp/
```

copies the *contents* of `project` into `/tmp/project`. Trailing slash on the source means "the contents of"; no trailing slash means "the directory itself".

## Moving and renaming

```bash
mv notes-backup.txt old-notes.txt
mv project project-v1
mv old-notes.txt /tmp/
```

`mv` does two things: **rename** (same filesystem) and **move** (across filesystems, it copies then deletes). It works on directories exactly like files. No `-r` flag needed — directories move atomically within the same filesystem.

## Deleting — the dangerous one

```bash
rm old-notes.txt
rm -r project-v1
rm -rf /tmp/build-artefacts
```

- `rm file` deletes a file.
- `-r` (recursive) deletes a directory and everything in it.
- `-f` (force) never prompts, ignores missing files — **use with extreme care**.

```bash
rm -rf /tmp/important-data
```

is instant and irreversible. There is no trash, no undo. **Always `ls` the target first.** Tab-complete the path so you know exactly what you are deleting.

:::warning
`rm -rf` as root can destroy your system in seconds. Never run it on a path you have not verified. Never use `*` with `rm -rf` unless you have `echo rm -rf *` first to see exactly what expands.
:::

## A safer pattern

```bash
ls -la /tmp/build-artefacts   # verify
rm -ri /tmp/build-artefacts   # -i prompts for each file
```

`-i` (interactive) asks before every deletion. For bulk cleanup, `rm -ri` lets you say `y` to each or `Ctrl+C` to abort.

## Practical examples

```bash
# Create a project skeleton
mkdir -p ~/projects/hello/{src,tests,docs}
touch ~/projects/hello/src/main.py
touch ~/projects/hello/README.md

# Backup before editing
cp /etc/ssh/sshd_config /etc/ssh/sshd_config.bak

# Move a whole tree
mv ~/projects/hello ~/projects/hello-v1

# Clean up build artefacts safely
ls -la target/
rm -ri target/
```

:::exercise Build and clean a small tree
Create `~/exercise/data/{raw,processed}`, put a dummy file in each, copy the whole tree to `~/exercise/backup`, then delete `~/exercise/data` interactively with confirmation.

```bash exercise
mkdir -p ~/exercise/data/{raw,processed}
touch ~/exercise/data/raw/input.csv
touch ~/exercise/data/processed/output.csv
# copy to backup, then remove data with prompts
```

```bash solution
mkdir -p ~/exercise/data/{raw,processed}
touch ~/exercise/data/raw/input.csv
touch ~/exercise/data/processed/output.csv
cp -r ~/exercise/data ~/exercise/backup
rm -ri ~/exercise/data
```
:::

:::quiz
? What does `mkdir -p a/b/c` do that `mkdir a/b/c` does not?
- Makes the directories read-only
+ Creates parent directories `a` and `a/b` if they don't exist
- Sets permissions to 755
- Makes a symlink instead
> `-p` (parents) creates the full path; without it, missing parents cause an error.

? What is the difference between `cp file dir/` and `cp -r dir1 dir2/`?
- The first copies contents; the second copies the directory itself
+ The first copies a file; the second copies a directory recursively
- The first preserves timestamps; the second does not
- They are the same
> `cp` on a file copies the file; `cp -r` on a directory copies the tree.

? Which `rm` flag makes it prompt before every deletion?
- `-f`
- `-r`
+ `-i`
- `-v`
> `-i` (interactive) asks `y/n` for each file. `-f` suppresses prompts.

? What does `mv project /tmp/` do if `project` is a directory?
- Copies project to /tmp and leaves the original
+ Moves the directory (and contents) to /tmp/project
- Moves only the files inside project to /tmp
- Fails because mv cannot move directories
> `mv` moves directories atomically within the same filesystem; across filesystems it copies then deletes.
:::

:::checklist
- I can create files with `touch` and directories with `mkdir -p`
- I can copy files and directory trees with `cp` and `cp -r`
- I can move and rename with `mv`
- I can delete files and directories with `rm` and `rm -r`, and I use `rm -ri` for safety
- I verify with `ls` before any destructive `rm`
:::

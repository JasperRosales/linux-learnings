---
title: What is an inode — and do hard links and symlinks really differ?
summary: Files are inodes; names are just pointers to them. Use stat and ls -i to see behind the names, then learn how hard links and symbolic links behave — and how each kind breaks.
nodes: Inodes | Soft Links / Hard Links
---

On a Unix filesystem, "a file" is really two objects. The **inode** is the real file: a numbered structure holding its size, timestamps, permissions, owner, and pointers to the data blocks. The **name** is just a directory entry pointing at an inode — a directory is literally a table of names → inode numbers. That split explains oddities like deleting a 40 GB file a process still holds open: the name is gone, but the inode lives until the last reference drops.

## Looking at inodes

Get the number with `ls -i` or the full story with `stat`:

```bash
ls -il notes.md
stat notes.md
```

```text
2621457 -rw-r--r-- 1 asper asper 1204 Dec  7 14:03 notes.md
```

```text
  File: notes.md
  Size: 1204        Blocks: 8          IO Block: 4096   regular file
Device: 8,2  Inode: 2621457  Links: 1
Access: (0644/-rw-r--r--)  Uid: ( 1000/  asper)   Gid: ( 1000/  asper)
Modify: 2026-12-07 14:03:11.220000000 +0100
Change: 2026-12-07 14:03:11.220000000 +0100
```

`Links: 1` is the **link count**: how many directory names point at this inode. The inode and its data are freed only when the count hits zero (and no process holds it open). Two timestamps confuse people: `Modify` (mtime) changes when the *content* changes; `Change` (ctime) changes whenever the inode itself does — permissions, owner, rename.

## Hard links: two names, one file

`ln` creates another directory entry pointing at the *same* inode:

```bash
ln notes.md notes-hardlink.txt
ls -il notes.md notes-hardlink.txt
```

```text
2621457 -rw-r--r-- 2 asper asper 1204 Dec  7 14:03 notes.md
2621457 -rw-r--r-- 2 asper asper 1204 Dec  7 14:03 notes-hardlink.txt
```

Same inode number, and the link count went from 1 to 2. There is no "original" and "copy" — both names are equally the file. Edit through either name and both show the change, because there is only one set of data. Delete one name and the file survives under the other.

:::note
Hard links have two limits: you cannot hard-link across filesystems (an inode number only means something within one filesystem), and by convention you cannot hard-link to a directory — it would allow loops in the tree.
:::

## Symbolic links: a name that points to a name

`ln -s` makes something different: a small special file whose *contents are a path*.

```bash
ln -s notes.md notes-symlink.txt
ls -il notes.md notes-symlink.txt
```

```text
2621457 -rw-r--r-- 2 asper asper   1204 Dec  7 14:03 notes.md
2622911 lrwxrwxrwx 1 asper asper      8 Dec  8 09:41 notes-symlink.txt -> notes.md
```

Different inode, type `l`, size 8 (the length of the string `notes.md`), and an obvious `->` target. Reading through a symlink makes the kernel follow the path; editing through it edits the target.

| | hard link | symlink |
|---|---|---|
| Points at | an inode | a path (a name) |
| Crosses filesystems | no | yes |
| Can link to a directory | no | yes |
| If target is deleted | file survives, count drops | dangling — breaks |

## When links break

The two kinds fail in opposite directions. Delete the last hard link and the data is gone for all names at once — they were never separate. Delete the file a **symlink** points to, and the symlink lives on as a *dangling* link:

```bash
rm notes.md
cat notes-symlink.txt
ls -l notes-symlink.txt
```

```text
cat: notes-symlink.txt: No such file or directory
lrwxrwxrwx 1 asper asper 8 Dec  8 09:41 notes-symlink.txt -> notes.md
```

The symlink still exists — its target does not. (Relative symlink targets resolve against the symlink's *own* directory, not yours — the classic source of broken links after moving things around.) In practice: prefer symlinks, because they are visible in `ls -l`, work across filesystems and for directories, and fail loudly; hard links shine behind the scenes in backup tools and atomic file-replacement tricks.

:::exercise Watch the link count
Create a file, hard-link it, and prove with `ls -i` that both names share an inode. Delete one name and confirm the data survives. Then make a symlink, delete its target, and see exactly how it fails.

```bash exercise
echo hello > original.txt
ln original.txt backup-name.txt
ls -il original.txt backup-name.txt
```

```bash solution
echo hello > original.txt
ln original.txt backup-name.txt
ls -il original.txt backup-name.txt   # same inode, Links 2
rm original.txt
cat backup-name.txt                   # hello — still there
ln -s backup-name.txt latest.txt
rm backup-name.txt
cat latest.txt                        # No such file or directory
ls -l latest.txt                      # dangling symlink
```
:::

:::quiz
? What does an inode actually store?
- The file's name and its data blocks
+ Size, permissions, owner, timestamps and pointers to data blocks — not the name
- Only the file's contents
- The list of directories containing the file
> Names live in directory entries; everything else about a file lives in its inode.

? After `ln a b`, you delete `a`. What happens to `b`?
- It becomes dangling and unreadable
+ It still holds the data; the link count drops
- Its content is copied so it keeps working as a separate file
- Both disappear
> Hard links each reference the same inode; data is freed only when the last name goes.

? How can you spot a symlink in `ls -l` output?
- Its size is always 0
+ The first character is `l` and the line ends with `-> target`
- Its permissions are always 777
- Its inode number equals its target's
> Symlinks show type `l` and print the target after `->`; the size is the length of the target path.

? Which link type can point across filesystems?
- Hard links
+ Symbolic links
- Both
- Neither
> An inode number is only meaningful within one filesystem; symlinks store a path, which can land anywhere.
:::

:::checklist
- I can explain the split between inode (the file) and directory entry (the name)
- I can find a file's inode number and link count with `ls -i` and `stat`
- I can create hard links with `ln` and predict the link count afterwards
- I can create symlinks with `ln -s` and read `ls -l`'s `->` notation
- I can explain how each link type behaves when its target or sibling names are deleted
:::

---
title: What do those rwx letters mean? File permissions
summary: Read and change permissions with chmod, in both symbolic and numeric form. Meet ugo, rwx and umask, and recognise the setuid and sticky bits on special files.
nodes: File Permissions | Managing Permissions
---

Run `ls -l` and every file wears a ten-character mask:

```bash
ls -l /bin/passwd script.sh
```

```text
-rwsr-xr-x 1 root root 59976 Jan  1  2025 /bin/passwd
-rwxr--r-- 1 asper asper   142 Dec  1 09:12 script.sh
```

The first character is the file type (`-` regular file, `d` directory, `l` symlink). The remaining nine are three groups of three: **user** (owner), **group**, **others** — each with `r` (read), `w` (write), `x` (execute). For the second file: the owner `asper` can read and write; everyone else can read but not modify. On a **directory** the letters shift meaning: `r` lists names, `w` creates/deletes files inside, and `x` (crucially) lets you *enter* and access the files at all — a directory without `x` is a list you can read but not walk into.

## chmod symbolic: who gets what

Symbolic mode spells out who/what/permission: **who** is `u` (owner), `g` (group), `o` (others), `a` (all); **operator** is `+` add, `-` remove, `=` set exactly; **perm** is `r`, `w`, `x`.

```bash
chmod u+x deploy.sh      # let the owner run it
chmod go-rwx secrets.txt # strip all access from group and others
chmod a=r file.txt       # everyone gets exactly read
```

The classic first command of every Linux learner — making a script executable — is just `chmod +x script.sh` (same as `a+x`; no, naming it `.sh` does not do it for you).

## chmod numeric: three octal digits

You will meet `755` and `644` constantly, in tutorials and in `ssh` error messages. Each digit encodes one group as 4 (read) + 2 (write) + 1 (execute): `7` = `rwx`, `6` = `rw-`, `5` = `r-x`, `4` = `r--`, `0` = none.

```bash
chmod 644 report.md   # rw-r--r-- : you write, world reads
chmod 600 id_rsa      # rw------- : private key, only you
chmod 755 deploy.sh   # rwxr-xr-x : you do everything, others read/run
```

`600` for SSH private keys is worth memorising: ssh refuses to use a key others can read, and you will meet that error sooner or later.

:::note
To predict what mode a *new* file gets, you need `umask`. Starting from the default 666 for files (777 for directories), the shell **subtracts** the umask bits. With the common umask `022`: 666 − 022 = 644 for files, 777 − 022 = 755 for directories. Run `umask` to see yours; `umask 077` in `~/.bashrc` makes everything private by default.
:::

## Special bits: setuid and friends

A fourth, leading digit exists for three special bits — you mainly need to recognise them:

- **setuid (4000, `s` in the owner's execute slot)**: the program runs with the *owner's* identity, not yours. `/bin/passwd` has it — editing `/etc/shadow` needs root, so `passwd` runs as root even when you invoke it.
- **setgid (2000, `s` in the group slot)**: same idea for the group; on directories, new files inherit the directory's group.
- **sticky bit (1000, `t` in the others' slot)**: on a directory, only a file's owner (or root) can delete files in it — `/tmp` is `drwxrwxrwt` for exactly this reason.

```bash
ls -l /bin/passwd /usr/bin/wall
ls -ld /tmp
```

```text
-rwsr-xr-x 1 root root 59976 Jan  1  2025 /bin/passwd
-rwxr-sr-x 1 root tty  35048 Mar 31  2024 /usr/bin/wall
drwxrwxrwt 13 root root 4096 Dec  8 07:55 /tmp
```

Ownership is separate from mode: `chown user:group file` (root only) changes *who* the ugo classes apply to. Permissions say what each class may do; ownership says which class you fall into.

:::warning
Never `chmod 777` anything to "fix" a permission problem — it hands write access to every user and process on the machine. Work out who actually needs which access and grant exactly that. Setuid is ignored on shell scripts, for good reason: too easy to hijack.
:::

:::exercise Lock it down
Create a file, confirm the default mode, restrict it to owner-only, then do the same for a directory including the ability to enter it.

```bash exercise
touch private.txt
ls -l private.txt
mkdir private.d
```

```bash solution
touch private.txt
ls -l private.txt        # -rw-r--r-- (with umask 022)
chmod 600 private.txt    # -rw-------
mkdir private.d
chmod 700 private.d      # drwx------
ls -ld private.d
```
:::

:::quiz
? What does the mode `755` mean?
- rwxrwxrwx
+ rwxr-xr-x
- rw-r--r--
- r-xr-xr-x
> 7 = rwx for the owner, 5 = rx for group and others — the typical mode for scripts and directories.

? A directory with mode `r--` for others...
- lets others list the files inside
+ lets others see file names but not access the files
- blocks others completely
- means nothing; directories ignore r
> Read lists names; without execute (`x`) you cannot stat or enter the files themselves.

? With umask 022, what mode does a new regular file get?
+ 644
- 755
- 600
- 666
> The kernel starts files at 666; the shell subtracts 022, leaving rw-r--r--.

? Why does /bin/passwd have a setuid bit?
- It changes its own permissions when run
+ It must run as root to write to /etc/shadow, no matter who invokes it
- It is owned by root, which implies setuid
- Every system binary is setuid
> Setuid lets a program run with the owner's (here root's) identity, so ordinary users can change their own passwords.
:::

:::checklist
- I can read a ten-character `ls -l` mode and say who can do what
- I can change permissions with both symbolic (`chmod u+x`) and numeric (`chmod 644`) modes
- I can explain what `r` on a directory means versus `x`
- I can predict new files' modes from `umask` and change the umask
- I can recognise setuid (`s`) and the sticky bit (`t`) on `/bin/passwd` and `/tmp`
:::

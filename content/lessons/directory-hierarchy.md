---
title: The Linux directory hierarchy (FHS)
summary: /, /etc, /var, /home, /usr, /bin, /tmp, /proc, /dev — what lives where and why. Navigate it with cd, ls, and man hier.
nodes: Directory Hierarchy Overview
---

Linux organises everything into a single tree rooted at `/`. The **Filesystem Hierarchy Standard (FHS)** defines what goes where so that every distribution, package and script can rely on the same locations. Learn the nine directories you will actually use, and you will never wonder where a config file or log lives.

## The tree at a glance

```bash
ls -l /
```

```text
drwxr-xr-x   2 root root  4096 Dec  8 09:00 bin
drwxr-xr-x   3 root root  4096 Dec  8 09:00 boot
drwxr-xr-x  18 root root  3680 Dec  8 10:00 dev
drwxr-xr-x  98 root root  4096 Dec  8 10:00 etc
drwxr-xr-x   3 root root  4096 Dec  8 09:00 home
drwxr-xr-x  16 root root  4096 Dec  8 09:00 lib
drwxr-xr-x   2 root root  4096 Dec  8 09:00 lib64
drwxr-xr-x   2 root root  4096 Dec  8 09:00 media
drwxr-xr-x   2 root root  4096 Dec  8 09:00 mnt
drwxr-xr-x   3 root root  4096 Dec  8 09:00 opt
dr-xr-xr-x 200 root root     0 Dec  8 10:00 proc
drwx------   4 root root  4096 Dec  8 09:00 root
drwxr-xr-x  24 root root   760 Dec  8 10:00 run
drwxr-xr-x   2 root root 12288 Dec  8 09:00 sbin
drwxr-xr-x   2 root root  4096 Dec  8 09:00 srv
dr-xr-xr-x  13 root root     0 Dec  8 10:00 sys
drwxrwxrwt  10 root root  4096 Dec  8 10:00 tmp
drwxr-xr-x  11 root root  4096 Dec  8 09:00 usr
drwxr-xr-x  13 root root  4096 Dec  8 09:00 var
```

On modern Debian/Ubuntu, `/bin`, `/sbin`, `/lib` and `/lib64` are symlinks into `/usr` — the real files live under `/usr` and the root-level names exist for compatibility.

## The nine directories you will touch

| Directory | Purpose | What you will find there |
|---|---|---|
| `/` | Root of the entire filesystem | Mount points for other filesystems; top-level directories only |
| `/etc` | **System-wide configuration** | `passwd`, `ssh/sshd_config`, `nginx/`, `apt/sources.list`, `fstab`, `crontab` — every service config lives here |
| `/var` | **Variable data** (logs, caches, spools, databases) | `log/syslog`, `log/auth.log`, `lib/docker/`, `lib/postgresql/`, `spool/cron/`, `www/` — anything that grows at runtime |
| `/home` | **User home directories** | `/home/asper/`, `/home/alice/` — your files, dotfiles, projects |
| `/usr` | **User-space programs & data** (read-only in principle) | `bin/`, `lib/`, `share/man/`, `local/` — installed packages, documentation, third-party software under `/usr/local` |
| `/bin` → `/usr/bin` | Essential user commands | `ls`, `cp`, `bash`, `grep`, `vim`, `nano` — the commands you type |
| `/tmp` | **Temporary files** (cleared on reboot) | Session files, build artefacts — write freely, expect it to vanish |
| `/proc` | **Kernel & process info** (virtual filesystem) | `1234/cmdline`, `meminfo`, `cpuinfo`, `version` — not real files, kernel data exposed as text |
| `/dev` | **Device files** (virtual filesystem) | `sda`, `ttyUSB0`, `null`, `random`, `tty` — hardware and pseudo-devices as files |

`/root` is the home directory for the root user (not `/home/root`). `/run` holds runtime data since boot (PIDs, sockets). `/opt` is for self-contained third-party packages. `/srv` is for data served by the machine (web roots, FTP). `/media` and `/mnt` are mount points for removable media and temporary mounts.

## /proc and /dev: not real files

```bash
ls -l /proc/self
```

```text
lrwxrwxrwx 1 asper asper 0 Dec  8 10:15 /proc/self -> 12345
```

`/proc/self` is a symlink to the **current process's directory**. Every PID gets a directory under `/proc` with its open files, memory maps, environment and command line. Reading `/proc/meminfo` asks the kernel for memory stats — no disk I/O happens.

```bash
ls -l /dev/sda
```

```text
brw-rw---- 1 root disk 8, 0 Dec  8 10:00 /dev/sda
```

`b` means **block device** (disks). `c` would be **character device** (serial ports, keyboards). `/dev/null` discards everything written to it; `/dev/zero` yields infinite NUL bytes. You interact with hardware by reading/writing these files.

## Finding things: man hier

The authoritative reference is on your machine:

```bash
man hier
```

which prints the full FHS specification with every directory's purpose. It is the only map you need.

:::note
`/usr` is historically "Unix System Resources" and was meant to be shareable read-only across machines. Modern systems treat it as the main installation tree; `/usr/local` is for software you compile yourself (outside the package manager). `/opt` is for vendor-supplied bundles that keep their own internal layout.
:::

## Navigating the hierarchy

```bash
cd /etc
ls -l ssh/sshd_config
```

```text
-rw-r--r-- 1 root root 3.2K Dec  8 09:00 ssh/sshd_config
```

```bash
cd /var/log
ls -l syslog auth.log
```

```text
-rw-r----- 1 syslog adm  45K Dec  8 10:15 auth.log
-rw-r----- 1 syslog adm 120K Dec  8 10:15 syslog
```

```bash
cd /proc
cat cpuinfo | head -10
```

```text
processor       : 0
vendor_id       : GenuineIntel
cpu family      : 6
model           : 142
model name      : Intel(R) Core(TM) i7-8565U CPU @ 1.80GHz
...
```

```bash
cd /dev
ls -l null zero random tty
```

```text
crw-rw-rw- 1 root root 1, 3 Dec  8 10:00 null
crw-rw-rw- 1 root root 1, 5 Dec  8 10:00 random
crw-rw-rw- 1 root root 1, 9 Dec  8 10:00 tty
crw-rw-rw- 1 root root 1, 5 Dec  8 10:00 zero
```

:::exercise Map three directories
Visit `/etc`, `/var/log` and `/proc` and find one file in each that interests you. Use `cat` or `head` to peek at it (remember: you are a regular user — some files need sudo). Write down the path and what it contains.

```bash exercise
cd /etc && ls -l
# pick one file, cat or head it
cd /var/log && ls -l
# pick one file
cd /proc && ls -l
# pick one file or cat meminfo | head
```

```bash solution
cd /etc && head -20 ssh/sshd_config
cd /var/log && head -5 auth.log
cd /proc && head -20 cpuinfo
```
:::

:::quiz
? Where do system-wide configuration files live?
- `/var/config`
- `/usr/etc`
+ `/etc`
- `/home/etc`
> `/etc` is the FHS-mandated location for host-specific system configuration.

? Which directory holds log files that grow at runtime?
- `/tmp`
- `/run`
+ `/var/log`
- `/proc/log`
> `/var` is for variable data; logs are the canonical example.

? What is `/proc`?
- A regular directory on disk
+ A virtual filesystem exposing kernel and process information
- Where process executables are stored
- The directory for procmail
> `/proc` contains no real files; reading them queries the kernel.

? What does the `b` in `brw-rw----` mean for `/dev/sda`?
- Binary file
+ Block device
- Backup file
- Bootable
> `b` = block device (disks); `c` = character device (streams like terminals).
:::

:::checklist
- I can name the purpose of `/`, `/etc`, `/var`, `/home`, `/usr`, `/bin`, `/tmp`, `/proc`, `/dev`
- I can find a service's config file in `/etc` and its logs in `/var/log`
- I understand that `/proc` and `/dev` are virtual filesystems, not on disk
- I can use `man hier` as the authoritative reference for the directory tree
:::

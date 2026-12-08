---
title: How Linux limits what processes can do
summary: ulimit for per-shell resource caps, /etc/security/limits.conf for login sessions, cgroups v2 for system-wide control, and the systemd directives that wire it all together.
nodes: ulimits | cgroups | Containerization
---

Runaway processes are a fact of life: a build that eats all your RAM, a log writer that fills the disk, a service that opens ten thousand sockets. Linux has two layers of defence: **ulimits**, an old per-process cap inherited parent to child, and **cgroups**, the modern kernel machinery that groups whole sets of processes and manages them together. Docker is just cgroups plus namespaces with a nice CLI — this lesson is what happens underneath.

## ulimit: per-process caps

`ulimit -a` shows the limits your shell will pass to every child:

```bash
ulimit -a
```

which prints (trimmed):

```text
core file size          (blocks, -c) 0
open files                      (-n) 1024
stack size              (kbytes, -s) 8192
max user processes              (-u) 63346
```

Two matter daily. **Open files** (`-n`) caps file descriptors per process — servers with many connections hit `Too many open files` at the default 1024. Raise it: `ulimit -n 4096`, which works up to the *hard* limit; each limit has a soft value (what applies now) and a hard value (the ceiling a soft value can be raised to). `ulimit -Sn` and `-Hn` show them separately. **Max user processes** (`-u`) caps forks — a fork bomb is simply this limit failing to exist. Test the memory cap harmlessly: `ulimit -v 50000; ls` → `ls: error while loading shared libraries: cannot allocate memory`. Limits only affect children of the shell that set them; nothing already running changes.

## limits.conf: making limits stick

Ulimits set in one terminal do not survive anywhere else. Login sessions get their defaults from `/etc/security/limits.conf` via `pam_limits`:

```bash
tail -5 /etc/security/limits.conf
```

which prints:

```text
#<domain>  <type>  <item>  <value>
asper      soft    nofile  4096
asper      hard    nofile  8192
*          soft    core    0
```

Format: who (`asper`, a group with `@`, or `*`), `soft`/`hard`/`-` (both), the item (`nofile`, `nproc`, `core`...), the value. Changes apply at the next login — log out and back in, then confirm with `ulimit -Sn`. System services do **not** read this file; they get limits from systemd unit files instead (`LimitNOFILE=8192`, `TasksMax=`).

## cgroups v2: control at the group level

A ulimit is one process's inheritance chain. A **cgroup** (control group) is a named set of processes the kernel manages together, with limits that cover the *sum* of the group. On modern Debian/Ubuntu it is cgroups **v2**, one unified hierarchy mounted at `/sys/fs/cgroup`:

```bash
mount | grep cgroup2
ls /sys/fs/cgroup
```

which prints:

```text
cgroup2 on /sys/fs/cgroup type cgroup2 (rw,nosuid,nodev,noexec,relatime)
init.scope  system.slice  user.slice
```

Controllers live in filenames: `memory.max` (hard memory cap), `memory.high` (soft cap, throttles before OOM), `pids.max`, `cpu.max`. You can create groups by hand — `mkdir /sys/fs/cgroup/mygroup`, write limits into the files, add PIDs — but on a systemd machine the clean interface is `systemd-run`. Here a 400 MB memory hog runs under a 200 MB cap and dies: `systemd-run --scope -p MemoryMax=200M stress --vm 1 --vm-bytes 400M`, which prints `Running scope as unit: run-u1234.scope` and then `stress: FAIL: ... memory write error: Cannot allocate memory`. The OOM kill shows up in `journalctl -k` as `Out of memory: Killed process`. Every systemd service is already in a cgroup under `system.slice` — that is what `systemctl status` shows when it prints the process tree.

## Exercise: cap a process

Find the current open-file soft limit, then run a subshell whose limit is much lower and run a command inside it.

```bash exercise
ulimit -____                 # show the soft limit on open files
bash -c '____ 128; ls /usr/lib'   # inside: cap open files at 128
```

```bash solution
ulimit -Sn
bash -c 'ulimit -n 128; ls /usr/lib | head -3'
```

:::quiz
? A process reports "Too many open files". What raised limit fixes it?
- `ulimit -u`
- `ulimit -v`
+ `ulimit -n`
- `ulimit -t`
> The limit on open file descriptors is `-n` (`nofile` in limits.conf terms).

? What does a cgroup limit that a ulimit cannot?
- The number of file descriptors for one process
- The stack size of one process
+ The total resources of a *set* of processes, managed as one unit
- The priority of a single thread
> ulimits are inherited per process; a cgroup's memory.max covers the sum of everything in the group.

? Where do systemd services get their resource limits?
- /etc/security/limits.conf
- ~/.bashrc
+ Directives like `LimitNOFILE=` in the unit file
- ulimit -H in the service's start script
> limits.conf applies to PAM login sessions only; systemd services use unit directives.
:::

:::checklist
- I can read `ulimit -a` and explain the open-files and max-user-processes limits
- I can explain soft vs hard limits and make a limit stick in `/etc/security/limits.conf`
- I can explain what cgroups v2 controls and where the files live
- I can cap a command's memory with `systemd-run --scope -p MemoryMax=`
:::

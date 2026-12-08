---
title: Resource limits — ulimits and cgroups
summary: Cap what a process may consume with ulimits and limits.conf, understand control groups (v2), and see how systemd slices and containers build on both.
nodes: ulimits | cgroups | Containerization
---

A runaway process — a memory-hungry build, a log growing until the disk fills, a script with an accidental `while true` — can take down a whole server. Linux gives you two layers of defence: **ulimits**, a per-process cap set when the process starts, and **cgroups**, kernel-level accounting and limiting of whole groups of processes. Docker and every other container runtime is, at its core, cgroups plus namespaces.

## ulimit: per-process limits

`ulimit` is a bash builtin that reports or sets resource limits for processes started from this shell:

```bash
ulimit -a
```

```text
core file size              (blocks, -c) 0
file size                   (blocks, -f) unlimited
max locked memory           (kbytes, -l) 8192
open files                  (-n) 1024
stack size                  (kbytes, -s) 8192
cpu time                    (seconds, -t) unlimited
max user processes          (-u) 63385
virtual memory              (kbytes, -v) unlimited
```

(output trimmed — your full list has more rows). The two you will meet in real life:

- **`-n`, open files** — the notorious "too many open files" error on a busy web server or database; the default 1024 counts every connection and file handle.
- **`-u`, max user processes** — caps total processes and threads per user; a fork bomb dies against this wall.

Every limit has two versions: a **soft** limit (what the process gets, and may raise itself) and a **hard** limit (the ceiling only root can raise). `ulimit -Sn` and `ulimit -Hn` show them separately; `ulimit -n 4096` raises the soft limit up to the hard one.

## /etc/security/limits.conf

A `ulimit` command only affects the current shell and its children — useless for services that start at boot. Persistent limits for logins go in `/etc/security/limits.conf`, read by `pam_limits` when you log in. Four columns: domain (user, `@group`, or `*`), type (`soft`, `hard`, or `-` for both), item (`nofile` = open files, `nproc` = processes), value:

```text
# domain    type    item    value
asper       soft    nofile  4096
asper       hard    nofile  8192
@developers hard    nproc   512
```

It takes effect on the next login, and the limits apply *per matching process*, not as a shared total — which is exactly why cgroups exist.

:::note
On modern Debian/Ubuntu, services started by systemd ignore `limits.conf` entirely. They get limits from unit directives — `LimitNOFILE=16384`, `LimitNPROC=512` — or from a drop-in: `sudo systemctl edit nginx`. Check what a running service actually got with `cat /proc/$(systemctl show -p MainPID --value nginx)/limits`.
:::

## cgroups: kernel-enforced groups

Ulimits cap a single process. **Control groups (cgroups)** let the kernel manage *sets* of processes together: a group's total CPU time, memory and I/O bandwidth are limited and accounted as one unit, and processes keep their group when they fork. This machinery is behind:

- systemd services — every unit lands in its own cgroup, so `systemctl status` can show a service's real CPU and memory;
- **containers** — Docker's `--memory 512m` and `--cpus 1.5` flags are cgroup settings, nothing more;
- OOM-killer decisions and desktop session management.

Modern Debian/Ubuntu runs **cgroups v2**, one unified hierarchy mounted at `/sys/fs/cgroup`, exposed as a filesystem — each directory a group, each file a knob:

```bash
ls /sys/fs/cgroup/
cat /sys/fs/cgroup/system.slice/nginx.service/memory.max
systemd-cgtop | head -n 6
```

```text
init.scope
system.slice
user.slice
...
max
Control Group                     Tasks   %CPU   Memory
system.slice                        412    2.3     1.2G
  system.slice/nginx.service          4    0.4    58.0M
user.slice                             5    0.8   412.0M
```

The files *are* the interface: write `500M` to `memory.max` to cap memory at 500 MiB, write `max` to lift the cap, read `memory.current` for live usage. A process joins a group by writing its PID to `cgroup.procs`.

## systemd slices and systemd-run

You rarely create cgroups by hand — **systemd** owns the tree. Slices group services hierarchically (`system.slice`, `user.slice`), and `systemd-run` throws any command into its own cgroup with its own limits, right now, no container needed:

```bash
sudo systemd-run --scope -p MemoryMax=500M -p CPUQuota=50% ./heavy-job.sh
sudo systemd-run --unit=backup -p MemoryMax=1G tar -czf /var/backups/home.tgz /home
```

`--scope` runs the command attached to your terminal with the given properties; without it, systemd starts a transient service you can follow with `journalctl -u backup`. This is the quickest honest answer to "how do I stop one script eating all the RAM" — and exactly the mechanism Docker's `--memory` and `--cpus` use.

## Exercise: find and raise the file limit

Check your shell's soft and hard file limits, inspect the limits of your session manager, and write a limits.conf rule for your user.

```bash exercise
# inspect current limits
ulimit -Sn
ulimit -Hn
# see the limits systemd applied to your user manager
cat /proc/$(pgrep -u $USER systemd | head -1)/limits | grep "open files"
```

```bash solution
ulimit -Sn
ulimit -Hn
cat /proc/$(pgrep -u $USER systemd | head -1)/limits | grep "open files"
# persistent fix — takes effect on next login:
sudo tee -a /etc/security/limits.conf <<'EOF'
asper   soft   nofile   8192
asper   hard   nofile   16384
EOF
```

:::quiz
? What is the difference between a soft and a hard ulimit?
- Soft applies to users, hard applies to processes
+ The process may raise its own soft limit up to the hard limit; only root can raise a hard limit
- Soft limits are not enforced
- Hard limits expire after reboot
> A process can raise its soft cap freely, but never above the hard cap, which only root may raise.

? Why might a systemd service ignore /etc/security/limits.conf?
- limits.conf only works after a reboot
+ limits.conf is applied by pam_limits at login; systemd services start outside that path
- systemd has no limit support
- The file is only read by cron
> PAM applies limits.conf on login; services started by systemd use unit directives like LimitNOFILE instead.

? What are cgroups used for?
- Encrypting files per group
+ Accounting and limiting CPU, memory and I/O for groups of processes
- Managing user group permissions
- Prioritising DNS lookups
> Cgroups are the kernel feature that measures and caps resource use per group of processes — the core of container limits.

? In cgroups v2, how do you cap a service's memory at 500 MiB?
- Edit /etc/security/limits.conf
- Run `ulimit -m 500M`
+ Write `500M` to the service's memory.max file under /sys/fs/cgroup
- Edit /proc/meminfo
> Cgroups v2 exposes limits as files under /sys/fs/cgroup; writing to memory.max sets the cap.
:::

:::checklist
- I can read `ulimit -a` and name the soft/hard open-file and process limits
- I can write a `/etc/security/limits.conf` rule and explain who it applies to
- I can explain what cgroups v2 is and find the tree under /sys/fs/cgroup
- I can run a command inside its own cgroup with `systemd-run --scope`
- I can explain how container memory/CPU limits are implemented with cgroups
:::

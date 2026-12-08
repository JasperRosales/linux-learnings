---
title: What is a process, and how do I see what's running?
summary: PIDs and parents, ps and pstree, a walkthrough of top, the /proc filesystem, and what load average really measures.
nodes: Listing / Finding Processes | Uptime and Load
---

A **process** is a running program: code in memory, open file descriptors, and a stack of kernel-managed state. Every process gets a unique **PID**, and every process except the first (`systemd`, PID 1) has a **PPID** — the process that started it. When the parent dies, the child is "reparented" to PID 1.

```bash
ps -p $$
```

```text
    PID TTY          TIME CMD
   2417 pts/0    00:00:00 bash
```

## Listing processes

The BSD style (`aux`, no dash) is the most readable for humans:

```bash
ps aux | head -5
```

```text
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1  0.0  0.2  16736  9984 ?        Ss   09:15   0:02 /sbin/init splash
root         412  0.0  0.4 118440 21388 ?        Ssl  09:15   0:01 /usr/sbin/NetworkManager
www-data    1032  0.1  0.9 241068 46120 ?        S    09:16   0:12 /usr/sbin/apache2 -k start
alice       2417  0.0  0.1   8240  5120 pts/0    Ss   10:02   0:00 -bash
```

The UNIX style (`-ef`) shows PPID instead of memory:

```bash
ps -ef | head -4
```

```text
UID          PID    PPID  C STIME TTY          TIME CMD
root           1       0  0 09:15 ?        00:00:02 /sbin/init splash
root         412       1  0 09:15 ?        00:00:01 /usr/sbin/NetworkManager
www-data    1032     900  0 09:16 ?        00:00:12 /usr/sbin/apache2 -k start
```

Both work on Debian/Ubuntu; on RHEL, `ps aux` is equally valid. Find one process by name:

```bash
pgrep -a apache2        # PID plus the command line
ps -fp $(pgrep -d, apache2)
```

## Seeing the tree

```bash
pstree -p | head -12
```

```text
systemd(1)─┬─NetworkManager(412)─┬─{NetworkManager}(445)
           │                     └─{NetworkManager}(448)
           ├─apache2(900)─┬─apache2(1032)
           │              ├─apache2(1033)
           │              └─apache2(1034)
           ├─sshd(521)───sshd(2390)───bash(2417)───pstree(2501)
           └─systemd-journal(318)
```

Parent-child relationships are instant to spot here — something `ps aux` hides.

## Watching with top

`top` refreshes every 3 seconds. The keys that matter most: `P` sort by CPU, `M` sort by memory, `k` kill a PID, `1` show individual cores, `q` quit. `htop` is the friendlier version (scrolling, tree view with `F5`, mouse clicks) — install it with `sudo apt install htop`.

```text
top - 10:14:32 up  5:59,  2 users,  load average: 0.42, 0.35, 0.31
Tasks: 214 total,   1 running, 213 sleeping,   0 stopped,   0 zombie
%Cpu(s):  3.2 us,  1.1 sy,  0.0 ni, 95.4 id,  0.2 wa
MiB Mem :  7856.0 total,   2142.5 free,   2891.3 used,   2822.2 buff/cache
    PID USER      PR  NI    VIRT    RES  %CPU  %MEM     TIME+ COMMAND
   1032 www-data  20   0  241068  46120   4.0   0.9   0:12.20 apache2
```

The header lines are a whole status page: load average (below), task counts (a `zombie` count above zero is worth chasing), CPU split (`us` user, `sy` kernel, `wa` waiting on disk I/O), and memory.

## Inside /proc

Every PID has a directory of live kernel data:

```bash
ls /proc/1032 | head -8
sudo cat /proc/1032/status | head -5
sudo readlink /proc/1032/exe    # the actual binary running
sudo cat /proc/1032/cmdline | tr '\0' ' '   # arguments, null-separated
```

```text
attr  cgroup  cmdline  comm  cwd  environ  exe  fd ...
Name:   apache2
State:  S (sleeping)
Pid:    1032
PPid:   900
/usr/sbin/apache2
```

## Uptime and load average

```bash
uptime
```

```text
 10:14:32 up  5:59,  2 users,  load average: 0.42, 0.35, 0.31
```

Load average is the mean number of processes **running or waiting to run** (including uninterruptible disk waits) over 1, 5, and 15 minutes. It is a queue length, not a percentage. On a 4-core machine, a load of 4.0 means exactly full; 8.0 means processes are queuing. Rule of thumb: compare load to your core count (`nproc`), not to 1.

:::exercise Find your busiest process
Show the three processes using the most memory right now, then look up the state and parent of your current shell in `/proc`.

```bash exercise
ps aux --sort=-%mem | head -4
```

```bash solution
ps aux --sort=-%mem | head -4
pid=$$
grep -E '^(State|PPid)' /proc/$pid/status
```
:::

:::quiz
? What does the PPID of a process tell you?
- How much memory it uses
+ The PID of the process that started it
- Its scheduling priority
- How long it has been running
> PPID is the parent's PID. Orphaned processes get reparented to PID 1.

? A load average of 8.0 on a 4-core machine means...
- 8% of total CPU capacity
- Nothing; load can never exceed the core count
+ On average 8 runnable/waiting processes, so two per core — the system is oversubscribed
- 8 processes are blocked on disk I/O
> Load is a queue length compared against core count; 8 on 4 cores means processes are waiting.

? Which directory exposes kernel-visible details of process 1032?
- /sys/1032
- /var/run/1032
+ /proc/1032
- /run/proc/1032
> /proc/<pid> contains live files like status, cmdline, and exe for every running process.
:::

:::checklist
- I can explain PID, PPID, and what happens when a parent dies
- I can list processes with `ps aux` and `ps -ef` and say what each column means
- I can navigate a process tree with `pstree -p` and find a PID with `pgrep`
- I can read the header of `top` and use its sort/kill keys
- I can interpret load average against my machine's core count
:::

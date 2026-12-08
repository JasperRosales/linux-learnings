---
title: Meeting a server for the first time — what do you check?
summary: A first-look checklist for any unfamiliar machine: uptime, disk, memory, running services, logins and the log trail of who's been trying to get in.
nodes: Server Review | Available Memory / Disk | Services Running
---

You have SSH access to a machine you have never seen — a new job's
production server, a friend's VPS, or one of your own after a year of
neglect. This lesson is a repeatable first-look checklist: five minutes
that tell you the machine's shape, health and history.

## First: how is it doing?

Run these in order — each frames the next.

```bash
uptime
```

```text
 09:41:22 up 47 days,  3:12,  2 users,  load average: 0.15, 0.10, 0.08
```

Uptime tells you when it last rebooted (47 days — patching overdue?) and
the **load average**: the average number of processes running or waiting,
over 1, 5 and 15 minutes. Rough rule: load persistently above the CPU
core count (`nproc`) means something is saturated.

```bash
free -h
```

```text
               total   used   free   shared  buff/cache  available
Mem:            7.8G   1.2G   4.9G    64M        1.7G       6.2G
Swap:           2.0G     0B   2.0G
```

Look at **available**, not `free` — Linux deliberately uses spare RAM for
file caching and reclaims it on demand. Near-zero "free" is normal; low
*available* plus swap in use is the real red flag.

```bash
df -h
```

```text
Filesystem      Size  Used Avail Use% Mounted on
/dev/sda3        39G   34G  2.7G  93% /
```

Disk full is the most common self-inflicted outage. Anything above ~85%
deserves `sudo du -xh / --max-depth=1 | sort -rh | head` to find the
consumer (logs and old backups are the usual suspects). Then a live look:

```bash
top
```

Press `1` for per-CPU, `Shift-M` to sort by memory, `Shift-P` by CPU, `q`
to quit. One screen answers: what is consuming, how much headroom exists,
whether anything looks wrong.

## Second: what is this machine for?

The set of listening services is the machine's true purpose statement:

```bash
ss -tulpn
```

```text
Netid State  Local Address:Port   Process
tcp   LISTEN 0.0.0.0:22            sshd [listener]
tcp   LISTEN 127.0.0.1:5432        postgres: main
tcp   LISTEN 0.0.0.0:443           nginx: nginx
```

`-t` TCP, `-u` UDP, `-l` listening only, `-p` the owning process, `-n`
numeric ports. Two things to read: what the server *does* (nginx,
postgres) and what is exposed where — `0.0.0.0` means all interfaces
(publicly reachable, firewall permitting), `127.0.0.1` means local-only.
A database on `0.0.0.0` is an incident waiting to happen. Then the
services systemd is running:

```bash
systemctl list-units --type=service --state=running | head -12
systemctl list-timers --no-pager | head -8
```

`list-units` shows active services; `list-timers` shows scheduled jobs
(backups, cert renewals, updates) — "what is supposed to happen here, and
when".

## Third: who has been here?

```bash
who
last -n 8
```

```text
asper    pts/0        192.168.1.10     Tue Dec  8 09:40   still logged in
reboot   system boot  6.8.0-45-generic Tue Nov  1 04:03   still running
asper    pts/0        192.168.1.10     Mon Dec  7 17:22 - 18:44  (01:22)
```

`who` is right now; `last` reads `/var/log/wtmp` — the history of logins
and reboots. Unknown usernames or IPs in `last` are a genuine security
question. Failed attempts live in the auth log:

```bash
sudo grep -c "Failed password" /var/log/auth.log
sudo lastb | head -5
```

`lastb` reads the failed-login log; thousands of `Failed password for
root` lines from foreign IPs are internet background noise — the argument
for the SSH hardening from the SSH lesson. Finish the tour in the logs:
`journalctl -b -p err` shows everything that went wrong *this boot*, often
a better health report than any single metric.

:::note
Copy the output of this whole checklist the first time you touch a
server. A baseline makes the next visit diagnostic: you are no longer
asking "what's normal?" but "what changed?"
:::

:::exercise Baseline your own machine
Run the full checklist on a machine you control and write the outputs to
a single file for future comparison.

```bash exercise
uptime > /tmp/baseline.txt
free -h >> /tmp/baseline.txt
df -h >> /tmp/baseline.txt
ss -tulpn >> /tmp/baseline.txt
journalctl -b -p err --no-pager | tail -20 >> /tmp/baseline.txt
```

```bash solution
{
  uptime
  free -h
  df -h
  ss -tulpn
  journalctl -b -p err --no-pager | tail -20
} > /tmp/baseline.txt
```

Both work; the grouped form is tidier. Re-run it after your next change
and diff the two.
:::

:::quiz
? On a healthy Linux server, is low "free" memory in `free -h` a problem?
- Yes, always add RAM
- Yes, clear the cache
+ No — cached memory counts as available and is reclaimed on demand
- Yes, unless swap is a file
> Look at the `available` column: buff/cache is working memory, not waste.

? What does `0.0.0.0:5432` in `ss -tulpn` output mean?
- Postgres listens on loopback only
+ The service listens on all interfaces — potentially reachable from the network
- Port 5432 is closed
- There are 5432 connections open
> 127.0.0.1 would mean local-only; 0.0.0.0 means every interface, firewall permitting.

? What does a load average of 4.0 on a 2-core machine suggest?
- Nothing, load is relative
- The machine is idle
+ More processes want CPU than the cores can serve — something is saturated
- There are 4 users logged in
> Load is runnable/waiting processes; above the core count it means work is queuing.

? Which command shows the history of logins and reboots?
- `who`
- `journalctl -b`
+ `last`
- `history`
> `last` reads /var/log/wtmp for past sessions; `who` is only the present moment.
:::

:::checklist
- I can read uptime and load average and judge them against `nproc`
- I can interpret `free -h` (available vs free) and `df -h` (chase >85% with `du`)
- I can enumerate listening services and local-only vs public bindings with `ss -tulpn`
- I can list running services and scheduled timers with systemctl
- I can review login history with `who`, `last` and `lastb`
:::

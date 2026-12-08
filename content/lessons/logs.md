---
title: Where does Linux write everything down?
summary: A tour of /var/log, the two logging systems behind it, logrotate, and how to follow a log like a professional.
nodes: Logs | Authentication Logs
---

When something goes wrong, the logs already know. Debian and Ubuntu keep
text logs under `/var/log` and mirror almost everything into the systemd
journal — you need to be fluent in both.

## A tour of /var/log

```bash
ls -l /var/log | head -8
```

```text
-rw-r-----  1 root adm   642K Dec  8 09:40 auth.log
-rw-r-----  1 root adm   1.1M Dec  8 09:35 kern.log
-rw-r-----  1 root adm   782K Dec  8 09:40 syslog
drwxr-xr-x  2 root adm   4.0K Dec  8 07:00 apt
```

The files that matter most: `/var/log/syslog` is the general system log —
nearly everything from services and the kernel (RHEL: `/var/log/messages`);
`/var/log/auth.log` records logins, sudo use and SSH attempts — every
authentication event (RHEL: `/var/log/secure`); `/var/log/kern.log` holds
kernel messages (hardware, drivers); `/var/log/dmesg` is a boot-time
snapshot of the kernel ring buffer. Reading them is plain text work:

```bash
sudo grep -i "failed password" /var/log/auth.log | tail -5
```

```text
Dec  8 09:38:22 web01 sshd[51240]: Failed password for root from 203.0.113.7 port 51022 ssh2
```

`auth.log` deserves special attention: it records who logged in, when, from
where, and every `sudo` command. On an internet-facing machine, `Failed
password for root` lines from unknown IPs are bots guessing passwords —
one more reason to prefer SSH keys.

## syslog vs journald

Two logging systems coexist. **rsyslog** is the classic daemon: it writes
plain text files in `/var/log`, rotated into `syslog.1`, `syslog.2.gz` and
so on — configurable, forwardable to remote log servers, readable with any
tool. **journald** is systemd's binary journal: indexed, structured, kept
in `/var/log/journal/`, and queried with `journalctl`, whose filtering no
text file matches:

```bash
journalctl -u nginx --since "1 hour ago"
journalctl -b -p err --no-pager | head
```

```text
Dec 08 09:12:04 web01 nginx[4812]: [error] open() "/var/www/html/favicon.ico" failed (2: No such file or directory)
```

In practice: journald is for *querying* (`-u`, `-b`, `-p`, `--since`);
text files are for *reading, grepping and shipping*. They are not
competitors — on modern Ubuntu, rsyslog gets its input from journald.

## logrotate

Logs would grow forever without rotation. **logrotate** runs daily and,
per its policy files in `/etc/logrotate.conf` and `/etc/logrotate.d/`,
renames logs (`syslog` → `syslog.1`), compresses older ones, and
eventually deletes them. Inspect a policy and dry-run it safely:

```bash
cat /etc/logrotate.d/rsyslog | head -12
sudo logrotate -d /etc/logrotate.d/rsyslog | less
```

`-d` is dry-run: it prints each decision (rotating, compressing,
postrotate) without touching files. When you install a service that logs
to its own file, drop a policy file into `/etc/logrotate.d/` — that keeps
it bounded.

## tail -f in practice

The most-used log command in real operations is following a log live while
reproducing a problem:

```bash
sudo tail -f /var/log/syslog
sudo journalctl -f -u ssh
```

`tail -f` prints the last 10 lines, then keeps printing new lines as they
arrive — Ctrl-C stops it. The rhythm: start the tail, trigger the action
(a login, a request), read exactly what the system thought about it.
`-n 50` starts with more history; `journalctl -f` is the same idea for the
journal.

:::note
Logs contain sensitive data (usernames, IPs, occasionally tokens in
URLs). Treat them like credentials: restrict permissions, don't paste
them wholesale into chat or tickets, and grep out the relevant lines.
:::

:::exercise Catch a login in the act
Start following the authentication log, then log in through SSH from a
second terminal and watch your own login land.

```bash exercise
sudo tail -f /var/log/auth.log
# in the other terminal: ssh localhost
```

```bash solution
sudo tail -f /var/log/auth.log
# then from another terminal:
ssh youruser@localhost
```

You should see `Accepted publickey` plus a
`pam_unix(sshd:session): session opened` line within a second.
:::

:::quiz
? Which log file records SSH login attempts and sudo usage on Ubuntu?
- /var/log/syslog
- /var/log/kern.log
+ /var/log/auth.log
- /var/log/dmesg
> auth.log holds every authentication event; RHEL calls the same file /var/log/secure.

? What is the key difference between journald and rsyslog?
- journald only logs the kernel
+ journald stores indexed binary data queried with journalctl; rsyslog writes plain-text files in /var/log
- rsyslog is deprecated on Ubuntu
- journald cannot be filtered
> Both run together: journald for structured querying, rsyslog for classic text logs.

? What does `logrotate` do?
- Deletes all logs weekly
+ Renames, compresses and eventually removes old logs on a schedule so they stay bounded
- Rotates log files between servers
- Sorts log entries by time
> Without rotation, /var/log would fill the disk; policies live in /etc/logrotate.d/.

? What does `tail -f /var/log/syslog` do?
- Shows the first lines of the log
+ Prints the end of the file and keeps streaming new lines as they are written
- Follows the log across rotation only
- Marks the log as read
> It follows the file live — start it, reproduce the problem, watch the entry appear.
:::

:::checklist
- I can name what goes into syslog, auth.log and kern.log
- I can search logs with `grep` and follow them live with `tail -f`
- I can query the journal by unit, priority and time with `journalctl -u/-p/--since`
- I can explain the syslog vs journald split and dry-run logrotate with `-d`
:::

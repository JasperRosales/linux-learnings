---
title: How do I read service logs with journalctl?
summary: Filter the journal by unit, follow it live, jump to a time window or boot, pick a severity, and cap its disk usage.
nodes: Checking Service Logs
---

On modern Debian/Ubuntu, logs no longer go only to flat text files. The journald daemon collects what systemd and every unit write into a **binary journal**; `journalctl` is how you read it. Debian also still runs rsyslog into `/var/log/syslog`, so both exist side by side.

## One unit at a time

```bash
journalctl -u nginx.service
```

```text
Dec 08 09:30:12 web01 systemd[1]: Starting nginx.service...
Dec 08 09:30:12 web01 nginx[812]: configuration file /etc/nginx/nginx.conf test is successful
Dec 08 09:30:12 web01 systemd[1]: Started nginx.service.
Dec 08 11:14:55 web01 systemd[1]: Reloading nginx.service...
```

`-u` filters to a unit. Add `-f` to follow it live — like `tail -f` — while you restart the service in another terminal. To see just the last N lines:

```bash
journalctl -u nginx -f
journalctl -u nginx -n 20 --no-pager
```

## Jump around in time

```bash
journalctl -u nginx --since "2026-12-08 09:00"
journalctl -u nginx --since "1 hour ago"
journalctl -u nginx --since "today" --until "10:00"
journalctl -u nginx -b           # since this boot
journalctl -b -1 -u nginx        # the previous boot — why did it die?
```

Relative strings like `"yesterday"` or `"15 min ago"` work. `-b` answers *what happened at startup?*; `-b -1` examines the boot before the current one.

## Filter by severity

`-p` takes a level: `emerg`, `alert`, `crit`, `err`, `warning`, `notice`, `info`, `debug` — and shows that level **and worse**:

```bash
journalctl -p err -b --no-pager | head -6
```

```text
-- Boot d34f9e0a7c8341e08d05f08cbcbdc9c0 --
Dec 08 09:15:51 web01 systemd-fsck[344]: /dev/sda1: clean, 312/6104832 files
Dec 08 09:22:07 web01 sshd[4401]: error: maximum authentication attempts exceeded
```

## Format and housekeeping

By default output goes through a pager; `--no-pager` suits scripts and pipes, `-o short-iso` gives compact timestamps, `-k` shows only kernel messages.

The journal lives under `/var/log/journal/` (persistent) or `/run/log/journal/` (volatile, wiped each boot). It grows without limit unless you cap it:

```bash
journalctl --disk-usage
sudo journalctl --vacuum-size=200M
sudo journalctl --vacuum-time=30d
```

```text
Archived and active journals take up 1.1G in the file system.
Vacuuming done, freed 919.1M of archived journals from /var/log/journal/...
```

For a permanent cap, set `SystemMaxUse=200M` in `/etc/systemd/journald.conf` and restart `systemd-journald`.

:::warning
Without enough privileges you see only your own user's logs. Use `sudo`, or add yourself to the `systemd-journal` group and log in again.
:::

:::exercise Debug a crashing unit
A service `myapp` keeps dying. Show its last 50 lines since boot, then only errors and above, then follow it live.

```bash exercise
systemctl status myapp
```

```bash solution
journalctl -u myapp -b -n 50 --no-pager
journalctl -u myapp -p err -b --no-pager
journalctl -u myapp -f
```
:::

:::quiz
? Which command follows nginx's log output live, like tail -f?
- journalctl -u nginx --tail
+ journalctl -u nginx -f
- journalctl -f nginx
- systemctl status -f nginx
> `-u` selects the unit and `-f` streams new entries as they arrive.

? What does journalctl -p err show?
- Only lines with the exact level err
- Only errors from the current boot
+ Entries at level err and every more severe level
- All entries, with errors highlighted
> `-p` sets a floor, so err also includes crit, alert and emerg.

? The journal has grown to 5G and you want it capped at 200M now. Which command?
+ sudo journalctl --vacuum-size=200M
- sudo rm -rf /var/log/journal
- journalctl --disk-usage=200M
- sudo truncate -s 200M /var/log/journal
> `--vacuum-size` removes the oldest archived journals until the total fits; the binary journal files must not be deleted by hand.
:::

:::checklist
- I can view and follow one unit's logs with `journalctl -u ... -f`
- I can slice logs by time with `--since`, `--until`, and `-b` including previous boots
- I can filter by severity with `-p` and know it includes worse levels
- I can check journal disk usage and shrink it with `--vacuum-size` or a journald.conf cap
- I know when sudo or the `systemd-journal` group is needed to see system logs
:::

---
title: How do I start, stop, and inspect services with systemd?
summary: Units and unit types, the systemctl verbs for daily work, and how enabled differs from active.
nodes: Starting / Stopping Services | Checking Service Status | Service Management (systemd)
---

A **unit** is anything systemd manages, described by a small config file. The types you meet first: `.service` (a daemon), `.timer` (a scheduled task), `.socket` (start a service on first connection), `.mount`, and `.target` (groups of units — the modern runlevel).

## The verbs

```bash
sudo systemctl start nginx
sudo systemctl stop nginx
sudo systemctl restart nginx
sudo systemctl reload nginx
sudo systemctl status nginx
```

`restart` stops and starts, with brief downtime; `reload` asks a running daemon to reread its config without dropping connections — only works if it supports that (`nginx` does). `reload-or-restart` falls back to a restart when it does not.

`status` is always the first thing to run when something misbehaves:

```bash
systemctl status nginx
```

```text
● nginx.service - A high performance web server and reverse proxy
     Loaded: loaded (/usr/lib/systemd/system/nginx.service; enabled; preset: enabled)
     Active: active (running) since Tue 2026-12-08 09:30:12 UTC; 2h 4min ago
   Main PID: 812 (nginx)
      Tasks: 3 (limit: 4602)
     Memory: 12.4M

Dec 08 09:30:12 web01 systemd[1]: Starting nginx.service...
Dec 08 09:30:12 web01 systemd[1]: Started nginx.service.
```

`Loaded ... enabled` means it starts at boot; `active (running)` means it is up **right now**. The two are independent — you can have either without the other. The trailing lines are recent journal entries; the next lesson covers the full logs.

## Boot behaviour: enable and disable

```bash
sudo systemctl enable nginx        # start at boot (creates a symlink)
sudo systemctl disable nginx       # do not start at boot
sudo systemctl enable --now nginx  # enable AND start in one command
```

`enable` starts nothing, and `start` does not survive a reboot — hence `--now`.

## Yes/no questions for scripts

```bash
systemctl is-active nginx
systemctl is-enabled nginx
systemctl is-active --quiet nginx || sudo systemctl restart nginx
```

```text
active
enabled
```

They exit nonzero on the negative answer, which is what makes the one-liner above work.

## Discovering units

```bash
systemctl list-units --type=service --state=running | head -5
systemctl list-unit-files --type=service | head -5
```

```text
UNIT                LOAD   ACTIVE SUB     DESCRIPTION
cron.service        loaded active running Regular background program processing
dbus.service        loaded active running D-Bus System Message Bus
nginx.service       loaded active running A high performance web server
ssh.service         loaded active running OpenBSD Secure Shell server
```

`list-units` shows what is loaded now; `list-unit-files` shows everything installed and whether it is enabled. After editing or adding a unit file, `sudo systemctl daemon-reload` makes systemd rescan them; `systemctl --failed` finds units in trouble.

:::note
The same commands work unchanged on RHEL, Fedora and SUSE — systemd is the standard everywhere. Only pre-2015 distributions still use SysV `service` and `chkconfig`.
:::

:::exercise Service health in one line
Write a one-liner that prints `nginx is UP` when the service is running, and otherwise starts it.

```bash exercise
systemctl is-active nginx
```

```bash solution
systemctl is-active --quiet nginx && echo "nginx is UP" || sudo systemctl start nginx
```
:::

:::quiz
? What is the difference between a service being "enabled" and "active"?
+ Enabled = starts at boot; active = running right now
- Enabled = running now; active = starts at boot
- They are synonyms
- Enabled = the config is loaded; active = a PID file exists
> The `Loaded` line shows enabled/disabled, the `Active` line shows the live state — either can hold without the other.

? When does reload fit better than restart?
- Never; restart is always safer
+ When the daemon can reread its config without dropping connections
- When the unit file itself was edited
- When the service failed at boot
> reload applies config changes live via a daemon-specific mechanism; restart briefly stops the service.

? You just created a new unit file. Which command makes systemd aware of it?
- systemctl enable myapp
- systemctl start myapp
+ sudo systemctl daemon-reload
- systemctl reload myapp
> systemd caches unit files in memory; daemon-reload rescans them, after which you can enable or start the unit.
:::

:::checklist
- I can name the common unit types and say what a target is
- I can start, stop, restart, and reload a service and pick the right verb
- I can read the `Loaded` and `Active` lines of `systemctl status`
- I can control boot behaviour with enable/disable and `enable --now`
- I can list running or failed units and know when daemon-reload is needed
:::

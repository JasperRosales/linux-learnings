---
title: How do I write a systemd service?
summary: Unit file anatomy — [Unit], [Service], [Install] — ExecStart, Restart and WantedBy, with a real example from start to finish.
nodes: Creating New Services
---

Most services beyond what distros ship live in `/etc/systemd/system`. The minimum viable service is three sections of plain text. The daemon that runs it, `systemd`, is itself PID 1.

```bash
ps -p 1 -o pid,comm
```

```text
    PID COMMAND
      1 systemd
```

## The unit file

Create `/etc/systemd/system/hello.service`:

```bash
sudo nano /etc/systemd/system/hello.service
```

```text
[Unit]
Description=Tiny demo web service
After=network.target

[Service]
Type=simple
ExecStart=/usr/bin/python3 /opt/hello/hello.py
WorkingDirectory=/opt/hello
Restart=on-failure
RestartSec=5
User=www-data

[Install]
WantedBy=multi-user.target
```

- `[Unit]` holds metadata and ordering: `Description`, plus `After=network.target` so the service starts once networking is up. Dependencies that fail together use `Requires=`; soft ordering uses `Wants=`.
- `[Service]` is the behaviour: `ExecStart` is mandatory. `Restart=on-failure` restarts on nonzero exit (`always` restarts even on clean stops), `RestartSec` spaces the attempts. `User=` drops privileges — never run services as root if you can avoid it.
- `[Install]` is the enable hook: `WantedBy=multi-user.target` means "start at boot for a normal server".

`Type=simple` (the default) fits a process that stays in the foreground. If your program forks itself, use `Type=forking`; if it needs a warm-up before it accepts work, `Type=notify` with `sd_notify`, or `Type=exec`.

:::note
Units in `/etc/systemd/system` override same-named ones in `/usr/lib/systemd/system`, where packages install their units. `systemctl edit nginx` creates an override drop-in for you instead of editing the packaged file.
:::

## Activate it

Three steps: reload systemd's view of unit files, enable boot start, and start now. `enable --now` does the last two at once.

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now hello
systemctl status hello
```

```text
● hello.service - Tiny demo web service
     Loaded: loaded (/etc/systemd/system/hello.service; enabled; preset: enabled)
     Active: active (running) since Tue 2026-12-08 11:02:11 UTC; 4s ago
   Main PID: 8842 (python3)
```

`enable` only creates the symlink `multi-user.target.wants/hello.service` — it does not start anything. A changed `ExecStart` or added script also needs `daemon-reload` before systemd notices.

## Update and verify

```bash
sudo nano /opt/hello/hello.py     # change something
sudo systemctl restart hello
journalctl -u hello -n 20 --no-pager
systemctl is-enabled hello && systemctl is-active hello
```

```text
enabled
active
```

If the unit fails to load — a typo in the file, a missing `ExecStart` — `systemctl status` says `failed` and `journalctl -u hello` shows why. `systemd-analyze verify /etc/systemd/system/hello.service` catches syntax errors before you restart anything.

:::exercise Ship a real unit
Put a tiny HTTP server under systemd: create `/opt/hello/hello.py` serving `http.server` on port 8000, write the unit, then enable and start it and confirm with `curl`.

```bash exercise
sudo mkdir -p /opt/hello
printf '<html>hello</html>' | sudo tee /opt/hello/index.html
```

```bash solution
printf '<html>hello</html>' | sudo tee /opt/hello/index.html
printf '[Unit]\nDescription=Hello web\nAfter=network.target\n\n[Service]\nExecStart=/usr/bin/python3 -m http.server 8000 --directory /opt/hello\nUser=www-data\nRestart=on-failure\n\n[Install]\nWantedBy=multi-user.target\n' | sudo tee /etc/systemd/system/hello.service
sudo systemctl daemon-reload
sudo systemctl enable --now hello
curl -s http://localhost:8000
```
:::

:::quiz
? Which section and key tell systemd what command actually runs?
- [Install] / WantedBy
- [Unit] / Description
+ [Service] / ExecStart
- [Service] / Restart
> ExecStart in the [Service] section is the only mandatory key; it names the process systemd launches and supervises.

? You edited /etc/systemd/system/hello.service. What must you run before restarting it?
+ sudo systemctl daemon-reload
- sudo systemctl enable hello
- sudo systemctl reset-failed
- Nothing — restart rereads the file
> systemd caches unit files in memory; daemon-reload makes it rescan /etc/systemd/system before the restart applies your edits.

? What does systemctl enable --now hello do?
- Starts hello now only
+ Creates the boot-start symlink and starts the service immediately
- Reloads the unit file
- Enables and reloads the daemon
> enable creates the multi-user.target.wants symlink for boot start; --now also starts the service right away.
:::

:::checklist
- I can explain the three sections of a unit file and what each key does
- I can write a working unit with ExecStart, Restart and User
- I can activate a new unit with daemon-reload and enable --now
- I can tell enable apart from start, and know when daemon-reload is needed
- I can debug a failing unit with status, journalctl, and systemd-analyze verify
:::

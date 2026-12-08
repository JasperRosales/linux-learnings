---
title: How do I stop a process safely (and when is -9 OK)?
summary: SIGTERM versus SIGKILL, kill, pkill, killall and pgrep, the full signal list, and why -9 is a last resort.
nodes: Process Signals | Killing Processes
---

A **signal** is a short message the kernel delivers to a process: a number plus a conventional meaning. You have already used one — `Ctrl+C` sends `SIGINT`. Signals are how you ask processes to stop, reload, or dump state.

```bash
kill -l | tr ',' '\n' | head -10
```

```text
 1) SIGHUP
 2) SIGINT
 3) SIGQUIT
 9) SIGKILL
15) SIGTERM
17) SIGCHLD
```

The ones you will actually send by name:

| Signal | Number | Meaning |
|---|---|---|
| `SIGTERM` | 15 | Please shut down cleanly. Can be caught and handled. |
| `SIGKILL` | 9 | Die now. The kernel removes the process; it cannot be caught. |
| `SIGHUP` | 1 | Historically "terminal hung up"; daemons read config and reload. |
| `SIGINT` | 2 | Interrupt — what `Ctrl+C` sends. |
| `SIGSTOP`/`SIGCONT` | 19/18 | Pause a process, resume it. |

## kill: by PID

`kill` sends `SIGTERM` unless you say otherwise:

```bash
kill 4123            # same as kill -15 4123 — polite request
kill -9 4123         # force
kill -HUP 1234       # ask a daemon to reload its config
```

## pkill, killall, pgrep: by name

```bash
pgrep -a firefox            # find PIDs by name (and show the command)
pkill firefox               # SIGTERM every firefox process
pkill -9 -f myscript.sh     # match the full command line, force
killall nginx               # kill by exact name
```

:::warning
`pkill` matches by pattern and can kill more than you intended — `pkill ash` would hit `bash`, `dash` and `flash` too. Run `pgrep -a` first to see exactly what will receive the signal. And never `kill -9` PID 1.
:::

## Why -9 is a last resort

`SIGTERM` lets the program clean up: flush buffers, close databases, remove lock and pid files, tell its supervisor it is stopping. `SIGKILL` permits none of that — the kernel just destroys the process. Consequences you may inherit:

- Databases and editors leave **lock files** and uncommitted writes behind.
- Applications can leave **stale pid files**, then refuse to start.
- A killed process holding an NFS mount or a locked file leaves the mess for the next process.

The escalation ladder for a stuck process:

```bash
kill 4123            # SIGTERM, wait a few seconds
kill -s KILL 4123    # only if it ignored SIGTERM
```

:::note
Processes in state `D` (uninterruptible sleep, usually stuck on I/O) ignore even `SIGKILL` until the I/O completes. If `kill -9` "fails", check the state column in `ps` before concluding anything is broken.
:::

## Signals for services

For systemd services prefer `systemctl` (see the services section) — it applies timeouts and restart policy. Signals still matter for bare processes, containers, and debugging. A common daemon idiom is `kill -HUP` to reload config without restarting, though most modern daemons use `systemctl reload` instead.

:::exercise Clean up a runaway process
Start a `sleep 600` in the background, find its PID, try to stop it politely, and only then force it. Verify it is gone.

```bash exercise
sleep 600 &
```

```bash solution
sleep 600 &
pid=$!
kill $pid
sleep 2
kill -0 $pid 2>/dev/null || echo "gone politely"
kill -9 $pid 2>/dev/null
pgrep -a sleep
```
:::

:::quiz
? What is the default signal when you run `kill 4123`?
- SIGKILL (9)
+ SIGTERM (15)
- SIGHUP (1)
- SIGINT (2)
> Plain kill sends SIGTERM, a polite request the process may handle to shut down cleanly.

? Why is kill -9 considered a last resort?
- It uses more CPU than other signals
- It kills the parent process too
+ The process cannot catch it, so it skips all cleanup like flushing data and removing lock files
- It only works on root's processes
> SIGKILL is delivered by the kernel directly; no handler runs, so buffers, lock files and pid files are left in a bad state.

? Which command shows exactly which processes pkill would match?
+ pgrep -a firefox
- kill -l firefox
- ps aux | wc -l
- pkill --dry-run firefox
> pgrep lists matching PIDs (with `-a`, the command lines too) without sending any signal.
:::

:::checklist
- I can name SIGTERM, SIGKILL, SIGHUP and SIGINT and explain what each is for
- I can list all signals with `kill -l`
- I can kill by PID with `kill` and by name with `pkill`/`killall`
- I can check what a pattern matches with `pgrep -a` before killing it
- I can explain why SIGKILL leaves lock files and stale state behind
:::

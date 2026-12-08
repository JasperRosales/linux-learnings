---
title: How do I reach another machine securely?
summary: The ssh client, key-based login, the config file that makes you fast, file transfer with scp/rsync, and the server side of the deal.
nodes: SSH | File Transfer
---

SSH (Secure Shell) is how Linux work actually happens — encrypted terminal
sessions to other machines, plus file transfer and tunnels. It is also the
front door of every server, and worth configuring defensively.

## The client and keys

The basic shape is `ssh user@host`:

```bash
ssh asper@192.168.1.20
ssh -p 2222 asper@db01.internal
```

The first connection to a new host asks you to confirm its host key; that
fingerprint is stored in `~/.ssh/known_hosts` and checked on every future
connection, so a sudden change to a server's key is worth investigating
(rebuilt server? or something in between?).

Password login is brittle and noisy — bots try it all day (see
`/var/log/auth.log`). Key pairs are the standard: a private key you keep
secret, a public key you scatter on servers.

```bash
ssh-keygen -t ed25519
ssh-copy-id asper@db01.internal
```

`ssh-keygen` creates `~/.ssh/id_ed25519` (private — never leaves the
machine) and `id_ed25519.pub` (public). `ssh-copy-id` appends the public
key to the server's `~/.ssh/authorized_keys`, and from then on login is
key-based; pasting the key into that file by hand does the same thing.

:::warning
Protect the private key: `chmod 600 ~/.ssh/id_ed25519`. ssh refuses keys
with loose permissions, and correctly so. Use `ssh-keygen -p` to add a
passphrase, and `ssh-agent` so you type it once per session.
:::

## The config file

Typing ports, users and key paths every time is for people without
`~/.ssh/config`. With it:

```text
Host db01
    HostName db01.internal
    User asper
    Port 2222
    IdentityFile ~/.ssh/id_ed25519

Host *.lab
    User root
```

Now `ssh db01` expands to everything above — and `scp`, `rsync` and port
forwarding all understand the same aliases. This file is the highest
value-per-line config on a developer machine.

## Moving files

Two tools, both riding over SSH:

```bash
scp backup.tar.gz asper@db01:/tmp/
scp -r asper@db01:/var/www/html ./html-copy
rsync -avz --delete ./site/ asper@db01:/var/www/site/
```

`scp` is the simple copier. `rsync` is the professional one: `-a` archive
(preserves permissions, times, symlinks), `-v` verbose, `-z` compresses in
transit, `--delete` mirrors deletions — and above all it is incremental:
only changed blocks travel, so the second sync of a big tree takes
seconds. For repeated syncs and backups, always reach for rsync.

## The server side and tunnels

The daemon is `sshd`, configured in `/etc/ssh/sshd_config`. The three
settings that matter on any exposed server:

```text
Port 22                       # a high port quiets the bots (signal reduction, not security)
PasswordAuthentication no     # keys only — kills brute-force login
PermitRootLogin no            # log in as a user, then sudo
```

After editing, validate and apply (reload, never restart — a restart
could kill your own session on a mistake):

```bash
sudo sshd -t && sudo systemctl reload ssh
```

`sshd -t` checks syntax; `reload` re-reads config without dropping
existing connections.

`ssh -L` forwards a local port through an encrypted connection to a
remote service — the standard trick for reaching a database that only
listens on localhost of a server:

```bash
ssh -L 5433:localhost:5432 asper@db01
```

While that session is open, `psql -h localhost -p 5433` reaches db01's
Postgres (5432) as if it were local. `-R` does the reverse — useful, and
a thing to disable on servers you don't control.

:::exercise Go passwordless
Create a key if you have none, install it on a machine you can reach
(even `localhost` works for practice), then log in without a password.

```bash exercise
ssh-keygen -t ed25519
ssh-copy-id asper@localhost
ssh asper@localhost 'hostname && uptime'
```

```bash solution
ssh-keygen -t ed25519
ssh-copy-id asper@localhost
ssh asper@localhost 'hostname && uptime'
```

Note the last command: ssh takes a command argument and runs it remotely
without an interactive session — the basis of all remote automation.
:::

:::quiz
? Where does the SSH server look for a client's public keys?
- ~/.ssh/id_ed25519
+ ~/.ssh/authorized_keys, in the target user's home directory
- /etc/ssh/ssh_known_hosts
- /etc/ssh/sshd_config
> ssh-copy-id appends your public key to that file; the private key never leaves your machine.

? What does `ssh -L 5433:localhost:5432 server` do?
- Opens port 5433 on the server's firewall
- Copies port 5432 to 5433 locally with rsync
+ Forwards local port 5433 through SSH to port 5432 on the server
- Changes the SSH port for that session
> `-L` is local forwarding: connections to localhost:5433 tunnel to the remote side.

? After editing /etc/ssh/sshd_config, what is the safe way to apply it?
- Reboot
- Restart sshd immediately
+ Validate with `sshd -t`, then `systemctl reload ssh`
- Run `ssh-copy-id` again
> `sshd -t` catches syntax errors; reload applies config without killing existing sessions.

? Why prefer `rsync -a` over `scp` for repeated large transfers?
- rsync encrypts better
+ rsync transfers only what changed, and `-a` preserves permissions, times and symlinks
- scp cannot copy directories
- rsync is faster than ssh
> scp always copies whole files; rsync's delta algorithm makes repeated syncs cheap.
:::

:::checklist
- I can connect with `ssh user@host` and understand host-key checking
- I can generate an ed25519 key and install it on a server with `ssh-copy-id`
- I can write a `~/.ssh/config` entry with HostName, User, Port and IdentityFile
- I can copy files with `scp` and sync directories with `rsync -avz`
- I know the sshd_config settings to harden an exposed server, and how to apply them safely
:::

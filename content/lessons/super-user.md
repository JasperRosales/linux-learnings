---
title: Acting as root — sudo done right
summary: Who is root, how su differs from sudo, why sudo -i and sudo -s are not the same, what visudo protects, and why you should not live as root.
nodes: Super User
---

On every Linux system one account stands above all permission checks: **root**, user ID 0. Root can read any file, kill any process, install software, and overwrite anything on any disk. Nearly everything in this course that touches `/etc`, `/var`, or system services needs root — which is why `sudo` exists.

## Who is root?

```bash
whoami
grep root /etc/passwd
```

```text
asper
root:x:0:0:root:/root:/bin/bash
```

The third field is the UID. A UID of 0 *is* the superuser, whatever the account is named — the kernel checks the number, not the name. Root's home is `/root`, not `/home/root`.

## su vs sudo

The old way to become root is `su` (substitute user):

```bash
su -
```

```text
Password:
root@web1:~#
```

Note the `#` prompt and the `root@web1` hostname. `su -` starts a full root login shell. It asks for **root's password**, and once you are in, everything you do is root until you type `exit`.

On Debian/Ubuntu the root account is **locked** by default — no valid password — precisely so `su` cannot be used. Instead you use `sudo`, which asks for **your own** password and checks whether you are allowed to run the command:

```bash
sudo apt update
```

```text
[sudo] password for asper:
Hit:1 http://deb.debian.org/debian bookworm InRelease
Reading package lists... Done
```

| | `su -` | `sudo` |
|---|---|---|
| Password asked | root's | your own |
| Scope | entire root session | one command (or a shell) |
| Accountability | only root did it | every command logged with your name |
| Granting access | know root's password | `/etc/sudoers` policy |

`sudo` is strictly better on multi-admin systems: `sudo` commands are logged in `/var/log/auth.log`, so you can always answer "who ran that".

## Who may sudo?

Debian/Ubuntu put allowed users in the `sudo` **group**; RHEL-family systems use the `wheel` group for the same job.

```bash
getent group sudo
```

```text
sudo:x:27:asper
```

The policy itself lives in `/etc/sudoers` plus drop-ins under `/etc/sudoers.d/`. Never edit it with a normal editor — a syntax error can lock you out of root entirely. Use `visudo`, which checks the syntax before saving:

```bash
sudo visudo
```

```text
# Allow members of group sudo to execute any command
%sudo	ALL=(ALL:ALL) ALL
```

That line grants the `sudo` group the right to run any command as any user. To grant someone access, add them to the group (`sudo usermod -aG sudo alice`) rather than editing the file by hand.

## sudo -i vs sudo -s vs plain sudo

Sometimes one command is not enough — you need a root shell for twenty consecutive commands. Two flags do it, differently:

- `sudo -i` — root's **login shell**: fresh environment, home `/root`, root's `.profile` and `.bashrc` loaded. This is what you want when acting as administrator.
- `sudo -s` — root's shell but keeping **your current environment** (`$HOME` may still point at your home directory, which can drop root-owned files in it).

```bash
sudo -i
whoami
pwd
```

```text
root
/root
```

:::warning
Beware `sudo su -` — it works, but `sudo -i` is the direct, intended spelling. And never run `sudo` for commands that do not need it: a mistyped `sudo rm` is the classic way to lose a server.
:::

## The sudo !! trick

You typed a long command and got scolded:

```bash
apt install htop
```

```text
E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)
Are you root?
```

`!!` expands to the previous command, so:

```bash
sudo !!
```

```text
sudo apt install htop
Reading package lists... Done
```

Bash replaces `!!` with the last command line and then runs it. Harmless, saves retyping, and worth knowing that `sudo` applies to whatever `!!` becomes — check it with `!!` alone or `echo !!` if unsure.

## Dangers of living as root

- **No safety net.** `rm -rf` as root deletes anything, including `/`. There is no confirmation prompt at UID 0.
- **Mistakes are global.** A stray `>` redirect as root can truncate a config file; as a user it can only damage your own files.
- **Malware escalates instantly.** Running a random script as root gives it total control.
- **Blast radius on shared systems.** Root changes affect every user on the machine.

The working pattern: stay a normal user, reach for `sudo` per command, use `sudo -i` for a genuinely root-shaped task, and `exit` back.

:::exercise Practise the patterns
Using sudo, inspect a root-only file, then reproduce it with `sudo -i`. Try the `sudo !!` trick with a command that fails without root.

```bash exercise
cat /etc/shadow
sudo cat /etc/shadow
apt install tree
sudo !!
sudo -i
whoami
pwd
exit
```

```bash solution
cat /etc/shadow            # Permission denied
sudo cat /etc/shadow       # works
apt install tree           # Permission denied
sudo !!                    # runs sudo apt install tree
sudo -i                    # root login shell: root@host, /root
exit
```
:::

:::quiz
? What makes an account the superuser?
- The name "root"
+ Having UID 0
- Being in the wheel group
- Owning /etc
> The kernel treats UID 0 as exempt from permission checks; the name is convention.

? What is the key difference between `su -` and `sudo`?
- su is faster
+ su asks for root's password and opens a full root session; sudo asks for your own and grants one command
- sudo cannot run apt
- su works only on Debian
> sudo logs each command against your username and delegates via policy, not password sharing.

? Why is the root account locked by default on Ubuntu?
- To save memory
+ So su cannot be used and all privileged access flows through sudo's logging
- Root does not need a password
- Because of a bug
> No root password means no password-sharing; every privileged action is attributable to a sudoer.

? What does `sudo !!` do?
- Runs the last command as your user
+ Re-runs the previous command prefixed with sudo
- Clears the screen and elevates
- Shows sudo history
> `!!` expands to the previous command line, so this repeats it with root privileges.
:::

:::checklist
- I can explain what UID 0 means and why the kernel, not the name, grants the power
- I can compare `su -` and `sudo` on passwords, scope, and logging
- I can check who may sudo with `getent group sudo` and edit policy safely via `visudo`
- I can choose correctly between `sudo`, `sudo -s` and `sudo -i`
- I use `sudo !!` to re-run a failed command with privilege, and avoid living as root
:::

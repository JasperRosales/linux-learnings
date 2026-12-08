---
title: How do I create, modify, and remove user accounts?
summary: The files that define users and groups, and the commands to manage them day to day.
nodes: Create / Delete / Update | Users and Groups
---

Every Linux user has an entry in `/etc/passwd` and (if they can log in) a hashed password in `/etc/shadow`. Groups live in `/etc/group`.

```bash
head -2 /etc/passwd
sudo head -1 /etc/shadow
```

```text
root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin

root:$y$j9T$K5x...hash...:19800:0:99999:7:::
```

**`/etc/passwd` fields**, colon-separated:

| Field | Example | Meaning |
|---|---|---|
| username | `root` | Login name |
| password | `x` | `x` means the hash lives in `/etc/shadow` |
| UID | `0` | User ID (0 = root) |
| GID | `0` | Primary group ID |
| GECOS | `root` | Comment field (full name, phone...) |
| home | `/root` | Home directory |
| shell | `/bin/bash` | Login shell |

**`/etc/shadow`** is root-only and holds the password hash (`*` or `!` means locked), plus ageing policy: last change, min/max age, warning days, inactivity, expiry.

## Creating users

`useradd` is the low-level tool; Debian/Ubuntu's `adduser` is a friendly wrapper that prompts and sets up the home directory.

```bash
sudo adduser alice
# or, scripted:
sudo useradd -m -s /bin/bash -c "Alice" alice
sudo passwd alice
```

`-m` creates the home directory from `/etc/skel`, `-s` sets the shell, `-c` fills the GECOS field.

## Modifying users

```bash
sudo usermod -s /bin/zsh alice       # change shell
sudo usermod -aG sudo,docker alice   # add supplementary groups
sudo usermod -L alice                # lock the account
sudo usermod -U alice                # unlock it again
```

:::warning
Always pair `-G` with `-a` (append). `usermod -G docker alice` **replaces** all of alice's supplementary groups, silently dropping her from `sudo`.
:::

For password policy, `chage` is the tool:

```bash
sudo passwd -e alice   # force a change on next login
sudo chage -M 90 -W 7 alice
chage -l alice         # show ageing info
```

## Deleting users

```bash
sudo deluser alice                        # keep the home directory
sudo deluser --remove-home alice          # remove it too
sudo deluser --remove-all-files alice     # also delete files owned by alice anywhere
```

:::note
On RHEL/Fedora, `adduser` is just a symlink to `useradd` with no prompts, and `userdel -r` replaces `deluser --remove-home`. `usermod` and `chage` work the same everywhere.
:::

## Inspecting users and groups

```bash
id alice              # uid, gid, and all groups
groups alice          # group names only
getent passwd alice   # works for LDAP/NSS users too
getent group sudo     # who is in the sudo group?
```

System accounts (daemons like `www-data`) have UIDs below 1000 and usually `/usr/sbin/nologin` as their shell — they exist to own files and run services, not to log in.

:::exercise Create a service account
Create a group `backup` and a system user `svc-backup` that belongs to it, cannot log in, and has its home at `/var/lib/backup`. Then verify.

```bash exercise
# groupadd, then useradd with the right flags
```

```bash solution
sudo groupadd backup
sudo useradd -r -g backup -d /var/lib/backup -s /usr/sbin/nologin svc-backup
id svc-backup
```
:::

:::quiz
? Where is the password hash stored on a modern Linux system?
- /etc/passwd
+ /etc/shadow
- /etc/group
- /home/.passwd
> `/etc/passwd` is world-readable and holds only an `x`; the hash lives in root-only `/etc/shadow`.

? What does `usermod -aG docker alice` do?
- Replaces all of alice's groups with just docker
+ Adds alice to the docker group, keeping her other groups
- Removes alice from docker
- Changes her primary group to docker
> `-a` appends the `-G` list; without it, `-G` replaces every supplementary group.

? Which command shows a user's UID, GID, and every group they belong to?
- whoami
- groups alice
+ id alice
- getent group alice
> `id` prints the numeric IDs and all group names; `groups` shows names only.
:::

:::checklist
- I can explain each field of `/etc/passwd` and the key fields of `/etc/shadow`
- I can create a user with `useradd` or `adduser` and set shell and home
- I can add a user to supplementary groups with `usermod -aG` without breaking `sudo`
- I can lock, unlock, and expire a password with `usermod` and `passwd`
- I can inspect membership with `id`, `groups`, and `getent`
:::

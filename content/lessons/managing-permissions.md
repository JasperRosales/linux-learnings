---
title: How do I change who owns a file?
summary: chown, chgrp and recursion, applied to real directories like /var/www — and why chown plus sudo is nearly root.
nodes: Managing Permissions
---

Every file has an **owner** (a user) and a **group**. `chown` changes the owner, `chgrp` changes the group. Both accept the `-R` flag to work recursively.

```bash
ls -l report.pdf
```

```text
-rw-r--r-- 1 alice developers 1523 Dec  8 10:14 report.pdf
```

## Changing ownership

```bash
sudo chown alice report.pdf            # owner only
sudo chown alice:developers report.pdf # owner and group
sudo chgrp developers report.pdf       # group only
sudo chown :developers report.pdf      # group only, same effect
```

You generally need root for this: only root may hand a file to another user, otherwise anyone could dodge disk quotas. That is why every example here uses `sudo`.

## Recursion on directories

Web roots are the classic case. A fresh `/var/www/html` is owned by `root:root`, so your deploy user cannot write to it:

```bash
sudo chown -R alice:www-data /var/www/html
```

`-R` descends into every subdirectory and file. For finer control, target files and directories separately with `find`:

```bash
sudo find /var/www/html -type d -exec chown alice:www-data {} +
sudo find /var/www/html -type f -exec chown alice:www-data {} +
```

## Combining ownership with chmod

Ownership alone does nothing without matching modes. A sensible web tree gives the owner write access and the web server group read access:

```bash
sudo chown -R alice:www-data /var/www/html
sudo find /var/www/html -type d -exec chmod 750 {} +   # rwx for owner, r-x for group
sudo find /var/www/html -type f -exec chmod 640 {} +   # rw- for owner, r-- for group
sudo find /var/www/html -type d -exec chmod g+s {} +   # new files inherit the group
```

The setgid bit (`g+s`) on a directory makes anything created inside inherit the directory's group, so files uploaded by `alice` stay readable by `www-data`. `ls -l` then shows `drwxr-sr-x`.

:::note
On RHEL/Fedora the web server group is `apache` instead of `www-data`. The commands are identical.
:::

:::details New user, new problems
When you copy files as root (`sudo cp -r site /var/www/html`), the copies are owned by `root`. An `rsync` or upload that worked yesterday then fails with *Permission denied* — check `ls -l` before blaming permissions modes; nine times out of ten it is ownership.
:::

## sudo implications

- Changing a file's owner requires root, so `chown` is always a `sudo` command.
- Anyone allowed to run `sudo chown` can take any file on the system — including `/etc/shadow` — so granting it in `sudoers` is effectively full root.
- Non-root users can still chown files **to themselves** (via group membership) but never to another user.

:::exercise Fix the deploy directory
`/var/www/mysite` is owned by `root:root`. Make `deploy` the owner, give group `www-data` read access, deny everyone else, and make new files inherit the group.

```bash exercise
# owner, then modes for directories and files, then setgid
```

```bash solution
sudo chown -R deploy:www-data /var/www/mysite
sudo find /var/www/mysite -type d -exec chmod 750 {} +
sudo find /var/www/mysite -type f -exec chmod 640 {} +
sudo find /var/www/mysite -type d -exec chmod g+s {} +
```
:::

:::quiz
? Which command changes the owner of /var/www/html and everything inside it to alice?
+ sudo chown -R alice /var/www/html
- sudo chown alice /var/www/html
- sudo chgrp -R alice /var/www/html
- sudo chmod -R alice /var/www/html
> `-R` makes chown recursive; `chgrp` changes groups, and `chmod` changes permissions, not ownership.

? What does `chmod g+s` on a directory do?
- Adds execute for the group
+ Makes new files inside inherit the directory's group
- Sets the sticky bit
- Grants write to the group
> The setgid bit on a directory passes its group ownership down to anything created inside it.

? Why should you think twice before granting a user `sudo chown`?
- chown is slow on large trees
+ Taking ownership of any file, including root's, is effectively full root access
- It only works on files they already own
- It breaks group inheritance
> With chown over sudo a user can claim /etc/shadow, setuid binaries, anything — so the grant is equivalent to root.
:::

:::checklist
- I can change owner, group, or both with `chown` and `chgrp`
- I can apply ownership recursively and explain why root is required
- I can set up a web directory with owner, group and setgid so uploads stay readable
- I can spot ownership problems (files owned by root) versus permission-mode problems
- I can explain why `sudo chown` in sudoers is effectively root access
:::

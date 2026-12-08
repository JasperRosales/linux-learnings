---
title: How do I install and remove software with apt?
summary: update versus upgrade, install, remove versus purge, searching and inspecting, autoremove, dpkg, and holding packages back.
nodes: Finding & Installing Packages | Listing Installed Packages | Install / Remove / Upgrade Packages
---

`apt` is Debian/Ubuntu's high-level package tool: it resolves dependencies, downloads from configured repositories, and hands the work to the lower-level `dpkg`, which actually unpacks the `.deb` files. (RHEL uses `dnf`; the concepts map one to one.)

## Refresh, then upgrade

```bash
sudo apt update
```

```text
Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease
Get:2 http://archive.ubuntu.com/ubuntu noble-updates InRelease [126 kB]
Get:3 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]
Fetched 252 kB in 1s (198 kB/s)
Reading package lists... Done
Building dependency tree... Done
All packages are up to date.
```

`update` **only refreshes the package index** — it installs nothing. It is the step you run before every install or upgrade so apt knows what versions exist.

```bash
sudo apt upgrade          # upgrade everything, never remove packages
sudo apt full-upgrade     # may also remove packages to resolve conflicts
```

`upgrade` is the everyday choice; `full-upgrade` (formerly `dist-upgrade`) lets apt sacrifice packages when dependencies shift, which is what version-release upgrades need.

## Install, remove, purge

```bash
sudo apt install nginx
sudo apt install nginx=1.24.0-2ubuntu7    # pin a specific version
sudo apt remove nginx                     # uninstall, keep config files
sudo apt purge nginx                      # uninstall AND delete config files
```

`remove` leaves `/etc/nginx` behind, so a later reinstall keeps your old settings — sometimes a feature, sometimes the bug you are chasing. `purge` is the clean slate. The same choice applies later at the *dpkg* level: `dpkg -P` purges.

:::warning
`apt install` never asks which packages you *meant*. A typo like `apt install python` may pull in an unexpected default set — read the "The following NEW packages will be installed" list before pressing Y.
:::

## Finding and inspecting packages

```bash
apt search "image resize"
apt show nginx | head -12
```

```text
Package: nginx
Version: 1.24.0-2ubuntu7
Priority: optional
Section: web
Origin: Ubuntu
Maintainer: Ubuntu Developers <ubuntu-devel-discuss@lists.ubuntu.com>
Installed-Size: 44.5 kB
Depends: nginx-core | nginx-full | nginx-light
```

What is already here?

```bash
apt list --installed | head -4
apt list --upgradable
dpkg -l | grep nginx          # dpkg's own table
dpkg -S /usr/sbin/nginx       # which package owns this file?
```

```text
Listing... Done
acl/noble,now 2.3.2-1build1.1 amd64 [installed]
adduser/noble,now 3.137ubuntu1 all [installed]
apache2-bin/noble,now 2.4.58-1ubuntu8.6 amd64 [installed,automatic]
```

`dpkg -S` is the reverse lookup you will reach for constantly: *which package provides this binary or library?*

## Housekeeping and holds

Old packages and their dependencies linger; clean them up deliberately:

```bash
sudo apt autoremove          # drop auto-installed packages nothing needs anymore
sudo apt clean               # delete cached .deb files in /var/cache/apt/archives
```

To keep a package at its current version through `apt upgrade` (for example a deliberately pinned driver):

```bash
sudo apt-mark hold nginx
apt-mark showhold
sudo apt-mark unhold nginx
```

:::note
If `apt update` ends in warnings about missing release files or unsigned repos, do not install from that source until you understand why — see the next lesson on repositories and GPG keys.
:::

:::exercise Clean up a machine
List every installed package mentioning `mysql`, find what owns `/usr/bin/ping`, then remove the mysql client and its no-longer-needed dependencies.

```bash exercise
dpkg -l
```

```bash solution
dpkg -l | grep -i mysql
dpkg -S /usr/bin/ping
sudo apt remove mysql-client-core-8.0
sudo apt autoremove
```
:::

:::quiz
? What does sudo apt update do?
- Installs security updates
- Upgrades all packages to the newest version
+ Refreshes the local package index from the repositories
- Clears the package cache
> `update` only re-fetches the list of available versions; the actual upgrading is done by `apt upgrade`.

? What is the difference between apt remove and apt purge?
- purge also deletes user data in /home
+ purge deletes the package's config files too; remove leaves them
- remove is faster
- purge uninstalls dependencies as well
> remove keeps /etc config files so a reinstall preserves settings; purge deletes them for a clean slate.

? You need to know which installed package provides /usr/bin/ping. Which command?
- apt search ping
+ dpkg -S /usr/bin/ping
- dpkg -l
- apt show ping
> `dpkg -S` does a reverse file lookup against installed packages; `apt search` searches names and descriptions instead.
:::

:::checklist
- I can explain apt update versus apt upgrade (and full-upgrade)
- I can install, remove, and purge packages and say when each fits
- I can search packages and read `apt show` output for versions and dependencies
- I can list installed and upgradable packages with apt and dpkg
- I can find a file's owning package with `dpkg -S`, hold packages, and tidy up with autoremove
:::

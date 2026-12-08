---
title: How do I install and manage software from repositories?
summary: Where apt gets its packages — sources.list.d, GPG keys, PPAs and third-party repos, pinning — plus snap and flatpak in practice.
nodes: Package Repositories | Snap
---

`apt` only knows about software someone told it to look for. That list of places lives in repository definitions — plain text files that give a URL, a distribution codename, which components to use, and a key to verify them.

## Where sources live

```bash
cat /etc/apt/sources.list.d/ubuntu.sources | head -12
```

```text
Types: deb
URIs: http://archive.ubuntu.com/ubuntu/
Suites: noble noble-updates noble-backports
Components: main restricted universe multiverse
Signed-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg
```

- `URIs` — the mirror to fetch from.
- `Suites` — the release codename (`noble` = Ubuntu 24.04) plus variants like `-updates` and `-security`.
- `Components` — `main` (officially supported), `restricted` (proprietary drivers), `universe` (community), `multiverse` (software with legal restrictions).
- `Signed-By` — the keyring whose signature proves the packages really came from that repository.

Older-style one-line sources still work in `/etc/apt/sources.list` and `*.list` files: `deb http://archive.ubuntu.com/ubuntu noble main universe`.

## Verifying with GPG keys

Every index file is signed. If you add a third-party repository without its signing key, `apt update` refuses it — that is a security feature, not a bug. The modern pattern is to keep the key out of the global trusted ring:

```bash
sudo curl -fsSL https://example.com/keys/repo.asc \
  -o /etc/apt/keyrings/example.asc
echo "deb [signed-by=/etc/apt/keyrings/example.asc] https://example.com/apt stable main" \
  | sudo tee /etc/apt/sources.list.d/example.list
sudo apt update
```

## Adding a repository (the PPA case)

A **PPA** is a personal package archive hosted on launchpad.net, common for newer versions of tools. On Ubuntu, `add-apt-repository` does the key-and-source dance for you:

```bash
sudo add-apt-repository ppa:deadsnakes/ppa
sudo apt update
sudo apt install python3.13
```

:::warning
A PPA is someone's personal build. Prefer the official repos; when you do add one, prefer named maintainers, and remove it (`sudo add-apt-repository --remove ppa:...`) when you no longer need it. A repo you added can replace almost any package on your system.
:::

## Pinning: when versions fight

If a third-party repo ships newer versions of core packages, you can tell apt which source wins. Pinning lives in `/etc/apt/preferences.d/`:

```text
Package: *
Pin: release o=LP-PPA-deadsnakes
Pin-Priority: 400
```

A priority below 500 means "only install this if nothing else provides it"; above 1000 means "downgrade to it if needed". Most people only need pinning when a repo gets pushy.

## Beyond apt: snap and flatpak

Ubuntu also ships **snap** — sandboxed packages that bundle their own dependencies and update automatically, published in channels like `stable`, `candidate`, `beta`, `edge`:

```bash
snap list | head -4
sudo snap install vlc
sudo snap install firefox --channel=beta
sudo snap refresh vlc --channel=stable
sudo snap remove vlc
```

```text
Name      Version   Rev    Tracking       Publisher   Notes
core22    20241119  1722   latest/stable  canonical✓  base
firefox   133.0     4890   latest/stable  mozilla✓    -
snapd     2.63      23258  latest/stable  canonical✓  snapd
```

**Flatpak** is the distro-neutral equivalent, strongest for desktop apps from Flathub:

```bash
flatpak remote-add --if-not-exists flathub https://flathub.org/repo/flathub.flatpakrepo
flatpak install flathub org.videolan.VLC
flatpak list
flatpak update
```

Snaps and flatpaks are bigger on disk and slower to start than apt packages, but they run the same on every release and never fight your system libraries.

:::note
Rules of thumb: system services and CLI tools from apt; desktop apps and anything needing a newer version than your release ships from snap/flatpak or a well-chosen repo.
:::

:::exercise Add a repo properly
Add the deadsnakes PPA, verify it appears in your sources, install `python3.13`, then list its snap equivalents for comparison.

```bash exercise
apt policy python3
```

```bash solution
sudo add-apt-repository ppa:deadsnakes/ppa
sudo apt update
sudo apt install python3.13
python3.13 --version
ls /etc/apt/sources.list.d/
```
:::

:::quiz
? What does the Signed-By field in a source definition point to?
- The mirror URL to download from
- The package maintainer's email
+ The keyring used to verify the repository's GPG signatures
- The Ubuntu release codename
> Signatures prove index files come from the real repository; Signed-By names the keyring holding the trusted public key.

? What is the main risk of leaving a PPA enabled?
- It slows down apt install
+ Its maintainer can publish packages that override core system software
- It disables Ubuntu security updates
- Snap packages stop updating
> Anything in an enabled repo with a higher pin can replace installed packages — so remove PPAs you no longer need.

? Which snap command moves an installed app from the beta channel to stable?
+ sudo snap refresh vlc --channel=stable
- sudo snap install vlc --stable
- sudo snap switch vlc stable
- sudo snap downgrade vlc
> `snap refresh` changes the tracked channel and updates the app in one step.
:::

:::checklist
- I can read a sources entry and explain URI, suite, component, and Signed-By
- I can add a third-party repo or PPA with its GPG key, and remove it again
- I can write a pin to keep a repo from overriding system packages
- I can install, list, refresh, and remove snaps and name the channels
- I can decide between apt, snap, and flatpak for a given piece of software
:::

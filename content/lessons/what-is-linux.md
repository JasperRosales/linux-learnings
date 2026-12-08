---
title: What is Linux, exactly?
summary: The kernel is not the distribution. Learn the difference, see where Linux actually runs, and why everything in this course happens in a terminal.
nodes: Linux
---

Ask someone what Linux is and you will get two answers, and both are right. **Linux** is a *kernel*: the program, started by the bootloader, that manages your CPU, memory, disks and network cards. A **distribution** — Debian, Ubuntu, Fedora, Arch — is that kernel plus everything that makes a computer usable: a shell, core utilities, a package manager, libraries, often a desktop. When people say "I run Linux", they mean a distribution built around the Linux kernel.
## The kernel does four jobs

The kernel is the layer between your programs and the hardware. Every process that runs, every file you open, every packet that leaves your network card passes through it.

- **Process management** — it decides which process gets the CPU next, and gives each process the illusion of owning the whole machine.
- **Memory management** — it hands out memory, isolates processes from each other, and pages less-used data out to swap.
- **Device handling** — drivers for disks, keyboards, GPUs and USB devices, exposed to users as files under `/dev`.
- **System calls** — the boundary. Programs never touch hardware directly; they *ask* the kernel via `open()`, `read()`, `write()`, `fork()` and friends.

Everything else on the system — `ls`, `bash`, your web browser — is ordinary user-space software asking the kernel to do things. That is why distributions can differ so much while all feeling like "Linux": same kernel, different user-space collections.
## Distributions: same kernel, different glue

A distribution is a curated, tested, updatable set of packages. The differences that actually matter to a beginner:

| Distro family | Examples | Package manager | Notes |
|---|---|---|---|
| Debian | Debian, Ubuntu, Mint | `apt` (`.deb`) | The dominant server family; what this course assumes |
| Red Hat | RHEL, Fedora, CentOS Stream | `dnf` (`.rpm`) | Common in enterprises; systemd like Ubuntu |
| Independent | Arch, openSUSE, Alpine | `pacman`, `zypper`, `apk` | Alpine is tiny and common in containers |

This course targets Debian/Ubuntu because they dominate servers and cloud instances. Only the package manager really differs elsewhere; everything you learn about files, processes, editors and the shell works the same on any family.
## Where Linux runs

More places than you think — usually invisibly:

- **Servers and the cloud.** The overwhelming majority of web servers, databases and cloud VMs run Linux. If you will ever administer a server, this course is for you.
- **Android.** Phones are Linux systems with a modified user space — over half the world's Linux machines fit in pockets.
- **Embedded and IoT.** Routers, smart TVs, cars, Raspberry Pis. Linux runs on almost every CPU architecture that exists.
- **Supercomputers.** All of the TOP500 supercomputers run Linux.
- **Your desktop**, possibly: ChromeOS is Linux, and Windows users develop inside Linux through WSL2, which runs a real Linux kernel.
## Why the terminal matters

You *can* administer Linux through graphical tools, but servers usually have no GUI at all — you reach them over SSH and get a shell. The terminal is also where Linux's real power lives:

- **Every tool is scriptable.** The same command you type by hand goes into a script unchanged.
- **Small tools compose.** `grep`, `sort`, `cut` and `wc` combine with pipes into pipelines no single GUI offers.
- **It documents itself.** `man` pages describe every command and config file on the system.
- **It is identical everywhere.** The skills transfer from a Raspberry Pi to an AWS instance without change.

```bash
uname -a
```

which prints, on an Ubuntu server:

```text
Linux web1 6.8.0-51-generic #52-Ubuntu SMP PREEMPT_DYNAMIC ... x86_64 GNU/Linux
```

One line tells you the kernel version (`6.8.0`), the distribution build (`Ubuntu`) and the CPU architecture (`x86_64`). You will learn to read such output everywhere in this course.
## How this course works

Lessons follow the [roadmap.sh Linux roadmap](https://roadmap.sh/linux) top to bottom: navigation, editors, the shell, streams, permissions, text processing, users, processes, systemd, packages, disks, boot, networking, scripting, troubleshooting and containers.

Each lesson shows **real commands and their real output** — there is no simulated terminal here. Copy the commands into your own machine (a laptop install, WSL2, a VM or a cheap cloud instance — any Debian/Ubuntu box) and watch what happens. Every lesson ends with an exercise, a quiz and a checklist: tick what you can honestly do, and the roadmap fills in.
:::note
"Linux" in the strict sense is just the kernel, started by Linus Torvalds in 1991. The user-space tools around it mostly come from the **GNU project**, which is why the Free Software Foundation insists on "GNU/Linux". You will see both names in the wild; nobody will arrest you for just saying Linux.
:::

:::exercise Your first terminal minute
If you have a terminal open (or ten minutes on a cloud VM), find out: who you are, what machine you are on, and what kernel it runs. Solution uses only commands from this lesson.

```bash exercise
whoami
```

```bash solution
whoami
hostname
uname -a
```
:::

:::quiz
? Strictly speaking, what is Linux?
- A complete operating system with a desktop
+ A kernel that distributions build operating systems around
- A programming language
- A package manager
> Linux is the kernel; distributions like Debian and Ubuntu package it with user-space tools.

? Which package manager does Ubuntu use?
- `dnf`
+ `apt`
- `pacman`
- `zypper`
> Ubuntu is a Debian derivative and uses `apt` with `.deb` packages; `dnf` is the Red Hat family's tool.

? Why do servers matter so much for learning the terminal?
- Terminals are faster than GUIs at everything
+ Servers usually have no GUI, so SSH to a shell is how you administer them
- GUI tools are not available for Linux
- Terminals use less network bandwidth
> Most Linux servers ship without a desktop environment; the shell is the only interface you get.

? What do all Linux distributions share?
- The same package manager
+ The same kernel
- The same desktop environment
- The same shell, bash, everywhere
> Distributions differ in packaging and user space but all run the Linux kernel.
:::

:::checklist
- I can explain the difference between the Linux kernel and a distribution
- I can name the package managers used by the Debian and Red Hat families
- I can name three kinds of devices that run Linux besides servers
- I can explain why the terminal is the primary interface on servers
:::

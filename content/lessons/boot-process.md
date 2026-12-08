---
title: What happens between the power button and the login prompt?
summary: Firmware, GRUB, kernel, initramfs, systemd — the five stages of booting Linux, and the commands that let you watch each one.
nodes: Booting Linux | Boot Loaders
---

When a server misbehaves at boot, you need to know which stage owns the
problem. Booting Linux is a relay race with five hand-offs.

## The five stages

1. **Firmware (BIOS or UEFI)** runs first: power-on self-test, hardware
   init, then loading the bootloader from the chosen device. UEFI — the
   modern replacement for BIOS — reads an EFI System Partition (a small
   FAT partition mounted at `/boot/efi`) instead of a boot sector.
2. **Bootloader — GRUB** on virtually every Linux install. GRUB shows a
   menu, lets you pick a kernel, and loads it. Its config,
   `/boot/grub/grub.cfg`, is generated: set options in `/etc/default/grub`
   and run `sudo update-grub`.
3. **Kernel + initramfs**. GRUB loads the compressed kernel (`vmlinuz-*`)
   plus the **initramfs**, a tiny temporary root file system holding the
   storage drivers needed to find and mount the real root file system.
4. **PID 1: systemd**. The kernel starts exactly one user process — on
   Debian/Ubuntu, `/usr/lib/systemd/systemd` — which brings up services in
   dependency order.
5. **Target and login**. systemd activates the *default target* —
   `graphical.target` on desktops, `multi-user.target` on servers — and
   you get a login prompt.

:::details What targets replaced
systemd targets are the successor of SysV runlevels: `multi-user.target`
≈ runlevel 3 (full multi-user, no GUI), `graphical.target` ≈ 5,
`rescue.target` ≈ single-user. Targets are units grouping dependencies, so
"which services start" is a dependency graph, not a script.
:::

## Checking and changing the boot

The default target is a symlink you can query and change:

```bash
systemctl get-default
```

```text
graphical.target
```

```bash
sudo systemctl set-default multi-user.target
sudo systemctl isolate multi-user.target
```

`set-default` changes future boots; `isolate` switches the running system
right now (on a desktop, it stops the GUI). On a server you are usually
already in `multi-user.target`.

## Watching a boot happen

The kernel ring buffer holds the earliest messages — drivers, disks,
firmware:

```bash
sudo dmesg | grep -iE "error|fail" | head
```

```text
[    1.234567] ata3.00: failed to set xfermode (err_mask=0x40)
```

The leading number is seconds since kernel start — great for spotting slow
hardware init. The ring buffer is volatile (cleared at boot), so for a
persistent, complete view of *this* boot use the journal:

```bash
journalctl -b
journalctl -b -p err
journalctl -b -u ssh
```

`journalctl -b` shows everything since the current boot (`-b -1` for the
previous one — essential when a machine boots but a service failed); `-p
err` filters to errors; `-u ssh` follows one unit. Kernel and service
messages appear in one timeline.

When a boot fails outright, intervene at the GRUB stage: pressing `e` at
the menu lets you edit kernel parameters — adding `systemd.unit=rescue.target`
or `single` boots to a maintenance shell, the standard escape hatch for a
broken fstab or a lost root password.

:::exercise Trace your own boot
Measure how long your machine took to boot, list the slowest units, and
check which target you are in.

```bash exercise
systemd-analyze
systemd-analyze blame | head
systemctl get-default
```

```bash solution
systemd-analyze
systemd-analyze blame | head -5
systemctl get-default
```

`systemd-analyze` splits boot time into firmware, loader, kernel and
userspace; `blame` ranks the slowest-starting units.
:::

:::quiz
? What is the initramfs for?
- Storing the bootloader menu
- Holding the kernel's compressed image
+ Loading storage/file-system drivers so the kernel can mount the real root
- Caching frequently used files at boot
> The kernel cannot read the real root until its drivers load; the initramfs provides them first.

? What does `systemctl get-default` show?
- The runlevel script in /etc/init.d
+ The target systemd activates at boot, e.g. multi-user.target
- The currently active target
- The default systemd service
> It reads the default.target symlink; `systemctl isolate` changes the *running* state.

? Which command shows all messages since the current boot, in one timeline?
- `dmesg --persist`
- `tail -f /var/log/syslog`
+ `journalctl -b`
- `last -x`
> `journalctl -b` merges kernel and service logs for this boot; `-b -1` shows the previous one.

? Where does GRUB read its menu configuration on Ubuntu?
- /boot/efi/EFI/grub.conf
- /etc/grub.conf
+ /boot/grub/grub.cfg, generated from /etc/default/grub
- /etc/default/grub directly
> grub.cfg is generated (by update-grub); you set options in /etc/default/grub and regenerate.
:::

:::checklist
- I can name the five boot stages in order: firmware → GRUB → kernel+initramfs → systemd → target
- I can check and change the default target with `systemctl get-default` / `set-default`
- I can inspect boot messages with `dmesg` and `journalctl -b`
- I can look at the previous boot's journal to diagnose a failed service
:::

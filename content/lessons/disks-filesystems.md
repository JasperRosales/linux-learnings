---
title: What is actually on my disks?
summary: Partitions, file systems, mounts and swap — how Linux turns raw block devices into directories you can use.
nodes: Disks and Filesystems | Filesystems | Mounts | Swap
---

Everything on Linux lives on a disk, but the kernel hides the hardware
behind layers: block devices, partitions, file systems and mounts.

## Seeing your disks

`lsblk` shows disks, partitions and mount points in one tree, read live
from the kernel:

```bash
lsblk
```

```text
NAME   MAJ:MIN RM  SIZE RO TYPE MOUNTPOINTS
sda      8:0    0   40G  0 disk
├─sda2   8:2    0  513M  0 part /boot/efi
└─sda3   8:3    0 39.5G  0 part /
sdb      8:16   0   20G  0 disk
```

`sda` is the first SATA/SCSI disk (`nvme0n1` an NVMe SSD); its partitions
are `sda1`, `sda2`, … A disk with no mount points (like `sdb`) is attached
but unused. `sudo fdisk -l` adds partition table details (DOS or GPT,
sizes, partition types), and `file /some/thing` identifies what any file —
or partition image — actually is.

## File systems and space

A **file system** organises files on a partition. The two you will meet
most: **ext4**, the Debian/Ubuntu default (mature, journaled, grows online
but never shrinks), and **xfs** (RHEL's default; very fast with large
files; grows with `xfs_growfs`, never shrinks). Formatting a partition is
one command — `sudo mkfs.ext4 /dev/sdb1` — and it destroys everything
there, so triple-check the device name.

`df -h` shows mounted file systems and their usage:

```bash
df -h
```

```text
Filesystem      Size  Used Avail Use% Mounted on
/dev/sda3        39G   12G   25G  33% /
```

The `Use%` on `/` is the most-watched number on any server. Its sibling,
`du -sh <dir>`, answers the follow-up — "*what* is filling the disk?":

```bash
du -sh /var/log
```

```text
1.4G    /var/log
```

## Mounts

Linux has no drive letters. A file system is **mounted** onto a directory;
everything under that directory lives on it. `/` is the root of the tree;
other mounts graft onto it.

```bash
sudo mount /dev/sdb1 /mnt/data
sudo umount /mnt/data
```

`umount` refuses with "target is busy" if a process holds files there;
`lsof +f -- /mnt/data` finds who. Hand-made mounts do not survive a
reboot — that is `/etc/fstab`'s job:

```text
# <device>  <mount point>  <type>  <options>        <dump>  <pass>
/dev/sdb1   /mnt/data      ext4    defaults,noatime  0       2
```

Six fields: device, mount point, type, mount options, dump flag (legacy,
always `0`), and `fsck` pass order (`0` = skip, `1` = root only, `2` = the
rest). Prefer `UUID=` (from `blkid`) over device names — device letters
can change between boots; UUIDs cannot.

:::warning
A bad `/etc/fstab` line can stop the machine from booting. After any
edit, run `sudo findmnt --verify` and `sudo mount -a` — fix errors now,
not next reboot.
:::

## Swap

Swap is disk space the kernel uses when RAM runs low — a partition
(`TYPE swap` in `lsblk`) or a file. Check it with `free -h` and
`swapon --show`. Swap also enables suspend-to-disk on desktops; on
servers it is insurance, because the alternative to swapping is the OOM
killer terminating processes. The sysctl `vm.swappiness` (default 60,
often lowered to 10) tunes how eagerly the kernel swaps.

:::exercise Find the biggest consumer
Your root file system is filling up. Identify which top-level directory
uses the most space, then show the total for `/var/log` in human units.

```bash exercise
df -h /
sudo du -xh / --max-depth=1 | sort -rh | head -15
du -sh /var/log
```

```bash solution
df -h /
sudo du -xh / --max-depth=1 | sort -rh | head
sudo du -sh /var/log
```

The `-x` on `du` stays on one file system, so it does not wander into
mounted drives.
:::

:::quiz
? Which command shows disks, partitions and their mount points as a tree?
- `df -h`
- `fdisk -l`
+ `lsblk`
- `mount`
> `lsblk` reads the kernel's block device tree, including mount points and sizes.

? In /etc/fstab, why prefer UUID= over /dev/sdb1?
- UUIDs are shorter
- UUIDs allow more mount options
+ Device names can change between boots; the UUID is fixed to the file system
- fstab requires UUIDs for ext4
> Device lettering depends on detection order; a UUID identifies the file system itself.

? What does `du -sh /var` tell you that `df -h` does not?
- Whether /var is mounted
+ How much space the contents of /var actually use
- The file system type of /var
- How much space remains on /var
> `df` reports the whole file system; `du` sums the sizes of files inside a directory.
:::

:::checklist
- I can read `lsblk` output and tell disks from partitions
- I can name the six fields of an `/etc/fstab` line
- I can find what is using disk space with `du -sh`
- I can check swap with `free -h` and `swapon --show`
:::

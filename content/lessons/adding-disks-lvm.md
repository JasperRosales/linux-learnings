---
title: How do I add a disk — and why does everyone use LVM?
summary: Take a fresh disk from raw device to mounted directory, then meet LVM, the flexible layer that makes resizing painless.
nodes: Adding Disks | LVM
---

A second disk is the classic sysadmin exercise: identify, partition,
format, mount, make permanent. Then meet LVM, which exists because doing
that by hand does not age well.

## Adding a disk, end to end

Find the new disk with `lsblk`; say it is `/dev/sdb`, unused. **Everything
below is destructive to `/dev/sdb`** — confirm the device name twice.

### 1. Partition it

```bash
sudo fdisk /dev/sdb
```

Inside fdisk's prompt: `g` creates a GPT table, `n` a new partition
(accept the defaults for one big one), `t` sets the type, `w` writes and
exits. `fdisk -l /dev/sdb` then shows `sdb1`. For non-interactive use,
`parted` does the same in one line:

```bash
sudo parted /dev/sdb --script mklabel gpt mkpart primary ext4 1MiB 100%
```

### 2. Format and mount it

```bash
sudo mkfs.ext4 /dev/sdb1
sudo mkdir -p /mnt/data
sudo mount /dev/sdb1 /mnt/data
```

The mount lasts only until reboot.

### 3. Make it permanent

Add a line to `/etc/fstab` using the UUID from `sudo blkid /dev/sdb1`,
then validate before relying on it:

```text
UUID=9c1f3a2e-77b4-4c8d-a1e0-5b6f8d2c4e7a  /mnt/data  ext4  defaults,noatime  0  2
```

```bash
sudo findmnt --verify
sudo umount /mnt/data && sudo mount -a && df -h /mnt/data
```

If `mount -a` succeeds, the disk will be there after every reboot.

## Why plain partitions run out

That works, but the partition is a fixed size: when it fills, you cannot
borrow space elsewhere; when a new disk arrives, migration is manual.
**LVM** (Logical Volume Manager) fixes this with a layer between disks and
file systems. **Physical volumes (PV)** are block devices you hand to LVM;
a **volume group (VG)** pools them together; **logical volumes (LV)** are
virtual "partitions" carved from that pool, formatted and mounted like any
block device. Adding a disk means adding a PV — no partition reshuffling.
Ubuntu's default installer uses LVM, so you may already have one: `sudo
vgs` and `sudo lvs` will tell.

## LVM in practice

Create a volume group from the new disk and carve out a logical volume:

```bash
sudo pvcreate /dev/sdb1
sudo vgcreate data-vg /dev/sdb1
sudo lvcreate -n data-lv -l 100%FREE data-vg
sudo mkfs.ext4 /dev/data-vg/data-lv
sudo mount /dev/data-vg/data-lv /mnt/data
```

LV device names follow `/dev/<vg>/<lv>`; mount it in fstab exactly as
above. The payoff comes when it fills up — say a third disk arrives:

```bash
sudo pvcreate /dev/sdc1
sudo vgextend data-vg /dev/sdc1
sudo lvextend -l +100%FREE /dev/data-vg/data-lv
sudo resize2fs /dev/data-vg/data-lv
```

`vgextend` adds capacity to the pool, `lvextend` grows the LV, and
`resize2fs` grows the mounted ext4 to fill it — no reboot, no unmounting,
no data migration. For XFS, follow `lvextend` with `sudo xfs_growfs
/mnt/data` (grow only; XFS cannot shrink). Shrinking ext4 requires
unmount, `e2fsck`, then `resize2fs` *before* `lvreduce` — which is why the
usual advice is to grow, not shrink.

:::note
LVM also gives cheap snapshots (`lvcreate -s`): a frozen copy-on-write
view of an LV, ideal for a consistent backup or a risky change with a
rollback path. Snapshots use free space in the VG, so leave headroom.
:::

:::exercise Grow a volume
Your VG `data-vg` has an LV `data-lv` mounted on `/mnt/data`, and you just
attached `/dev/sdc` (already partitioned). Put all its new space into
`/mnt/data` without downtime, for ext4.

```bash exercise
# 1. make sdc1 a physical volume
# 2. add it to data-vg
# 3. grow data-lv by all free space
# 4. grow the ext4 file system
```

```bash solution
sudo pvcreate /dev/sdc1
sudo vgextend data-vg /dev/sdc1
sudo lvextend -l +100%FREE /dev/data-vg/data-lv
sudo resize2fs /dev/data-vg/data-lv
```

Check progress along the way with `pvs`, `vgs` and `lvs`.
:::

:::quiz
? In LVM, what is a Volume Group?
- A group of identical file systems
- A RAID array
+ A storage pool built from physical volumes, from which logical volumes are carved
- A set of mount points in fstab
> PVs contribute space to a VG; LVs are allocated out of that shared pool.

? Which command grows an ext4 file system online?
+ `resize2fs`
- `mkfs.ext4`
- `lvcreate`
- `fsck`
> `resize2fs` grows a mounted ext4 to the LV's new size. XFS uses `xfs_growfs` instead.

? What does `lvextend` change?
- The file system size
+ The size of the logical volume (block device), not the file system on it
- The volume group's name
- The physical volume's size
> Growing is two steps: `lvextend` the LV, then `resize2fs`/`xfs_growfs` the file system.
:::

:::checklist
- I can take a new disk from partitioning through `mkfs` to a persistent fstab mount
- I can explain the PV → VG → LV hierarchy of LVM
- I can create a VG and an LV with `pvcreate`, `vgcreate` and `lvcreate`
- I can grow a logical volume and its file system online with `lvextend` and `resize2fs`
:::

---
title: How do two machines actually talk?
summary: Interfaces, IP addresses, routes and subnets — the mental model behind `ip a` and `ping`, from the TCP/IP stack down to ARP.
nodes: TCP/IP Stack | Subnetting | Ethernet & arp/rarp
---

Before SSH, DNS or firewalls make sense, you need the layer beneath them:
how your machine sees the network, what an IP address encodes, and how
packets find their way out. One command family shows it all: `ip` (from
the `iproute2` package), which replaced the old `ifconfig`.

## Interfaces and addresses

```bash
ip a
```

```text
1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 ...
    inet 127.0.0.1/8 scope host lo
2: enp0s3: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 ...
    inet 192.168.1.50/24 brd 192.168.1.255 scope global enp0s3
```

- `lo` is **loopback** — `127.0.0.1`, your own machine. Traffic to it
  never touches the wire; services use it to talk to themselves.
- `enp0s3` is a real Ethernet NIC (`eth0` on older setups, `wlp*` for
  Wi-Fi). `UP` means it is enabled; `inet` gives its IPv4 address.
- `192.168.1.50/24` — an address plus its **prefix length**, which defines
  the subnet.

```bash
ip route
```

```text
default via 192.168.1.1 dev enp0s3 proto dhcp
192.168.1.0/24 dev enp0s3 proto kernel scope link src 192.168.1.50
```

The routing table answers "which interface and gateway for this
destination?" — the `default via` line is where everything not local
goes: your router/gateway.

## IPv4 and the dotted quad

An IPv4 address is a 32-bit number written as four bytes: `192.168.1.50`.
It is two things at once: a **network** portion ("which street") and a
**host** portion ("which house"). The netmask or CIDR prefix says where
the split is:

| CIDR | Netmask | Addresses | Typical use |
|---|---|---|---|
| /8 | 255.0.0.0 | 16.7M | Huge nets; `10.0.0.0/8` is private |
| /16 | 255.255.0.0 | 65,536 | Docker's `docker0`, mid-size LANs |
| /24 | 255.255.255.0 | 256 | The classic home/LAN subnet |

Memorise the private ranges from RFC 1918 — you will see them everywhere
(LANs, VMs, containers, clouds): `10.0.0.0/8`, `172.16.0.0/12`,
`192.168.0.0/16`. They are not routable on the public internet. In a
`/24`, `.0` is the network address, `.255` the broadcast, `.1` is
conventionally the gateway, so hosts live on `.2`–`.254`. Deeper subnetting
maths (splitting networks, VLSM) is worth its own session later; the prefix
idea is what you need daily.

## From IP to MAC: ARP

IP addresses are logical; Ethernet frames are delivered to **MAC
addresses** — the hardware address of the NIC (`link/ether 08:00:27:aa:bb:cc`
in `ip a` output). **ARP** (Address Resolution Protocol) is the glue: "who
has 192.168.1.1? tell 192.168.1.50" — and the answer is cached:

```bash
ip neigh
```

```text
192.168.1.1 dev enp0s3 lladdr b8:27:eb:11:22:33 REACHABLE
```

ARP only works on the local subnet. For anything farther away, your
machine hands the packet to the gateway (the `default via` route), and
each router along the way repeats the process. That division of labour is
the essence of the TCP/IP stack: Ethernet delivers hop-to-hop on the local
wire, IP routes end-to-end across networks, and TCP/UDP layer ports onto
that for individual services (SSH's 22, HTTP's 80 — covered later).

## Who configures all this?

Two managers compete on Linux today. **NetworkManager** is the default on
Ubuntu desktops and Debian workstations — configure it with `nmcli` or the
GUI. **systemd-networkd** is lighter, common on servers, containers and
embedded systems, configured by files in `/etc/systemd/network/`. Ubuntu
Server adds netplan (`/etc/netplan/*.yaml`), which generates config for
whichever backend is active. Check which one runs with
`systemctl status NetworkManager systemd-networkd` before editing anything
— editing config for the wrong one changes nothing.

:::note
The classic troubleshooting starter is `ping` — it uses ICMP, a control
protocol riding alongside IP. The full link-by-link method is built in
the network troubleshooting lesson.
:::

:::exercise Map your own network
Identify your interfaces, your default gateway, and your ARP neighbours,
then confirm you can reach the gateway.

```bash exercise
ip -br a
ip route | head -3
ip neigh
ping -c 3 $(ip route | awk '/default/ {print $3; exit}')
```

```bash solution
ip -br a
ip route
ip neigh
ping -c 3 $(ip route | awk '/default/ {print $3; exit}')
```

`ip -br a` is the brief form — one line per interface — perfect for
quick checks.
:::

:::quiz
? What is the loopback interface for?
- Connecting to the internet
+ Letting the machine talk to itself at 127.0.0.1 without touching the network
- Resolving hostnames
- Bridging Wi-Fi and Ethernet
> Loopback traffic stays inside the kernel; services use it to reach each other locally.

? In 192.168.1.50/24, what does the /24 tell you?
- The interface speed
+ The first 24 bits are the network part; hosts range over 192.168.1.0–255
- There are 24 devices on the network
- The subnet is public
> The prefix splits address into network and host bits; /24 = netmask 255.255.255.0.

? Which of these is a private (non-routable) range?
- 8.8.8.0/24
- 172.32.0.0/16
+ 10.0.0.0/8
- 192.169.0.0/16
> RFC 1918 private ranges are 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16.

? What does ARP do?
- Assigns IP addresses via DHCP
+ Resolves a local IP address to a MAC address on the same subnet
- Routes packets between subnets
- Encrypts Ethernet frames
> Ethernet delivers by MAC; ARP asks "who has this IP?" on the local link and caches the reply.
:::

:::checklist
- I can read `ip a` output: interfaces, state, addresses
- I can explain network vs host bits and read a CIDR prefix
- I can name the three RFC 1918 private ranges
- I can find my default gateway with `ip route` and test it with `ping`
- I can explain what ARP does and inspect the cache with `ip neigh`
:::

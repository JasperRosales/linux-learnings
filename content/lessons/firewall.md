---
title: What is listening, and who gets in?
summary: ufw for daily work, and the netfilter/iptables/nftables layer underneath it — plus the ports that matter on any server.
nodes: Netfilter
---

A firewall decides which packets your machine accepts. On Linux the
decision engine is **netfilter**, the framework inside the kernel; what
you type at the shell is just a friendlier front end for it. This lesson
gives you the daily driver (ufw) and the mental map of what is under it.

## ufw: the everyday front end

ufw (Uncomplicated Firewall) is Ubuntu's default front end and the one you
will use most days. The essential sequence on a fresh server:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw enable
sudo ufw status verbose
```

```text
Status: active
Logging: on (low)
Default: deny (incoming), allow (outgoing), disabled (routed)

To                         Action      From
--                         ------      ----
22/tcp (OpenSSH)           ALLOW IN    Anywhere
```

Read the logic: **default deny incoming** means nothing gets in unless you
explicitly allow it; outgoing stays open; then you poke holes one service
at a time. `allow OpenSSH` uses an app profile (`ls
/etc/ufw/applications.d`) that opens 22/tcp — `allow 22/tcp` or
`allow 80,443/tcp` work equally well. Enable *last*, and always allow SSH
*before* enabling, or you can lock yourself out of a remote box.

Everyday additions and removals:

```bash
sudo ufw allow 80,443/tcp
sudo ufw allow from 192.168.1.0/24 to any port 22 proto tcp
sudo ufw deny 3306/tcp
sudo ufw delete allow 3306/tcp
```

The source-restricted allow is the pattern worth internalising: SSH only
from your office subnet, a database port only from the app server. Not
"open to the world, filter later".

## The layer beneath: netfilter, iptables, nftables

You will meet all three names; here is how they fit:

- **netfilter** is the kernel framework — hooks at the points where
  packets traverse the stack (in, out, forward). Not a command; the
  machinery.
- **iptables** is the classic userspace tool over netfilter. It organises
  rules into *tables* (`filter`, `nat`) and *chains* (`INPUT`, `OUTPUT`,
  `FORWARD`), matched top to bottom until a rule accepts or drops the
  packet. Still everywhere in older docs and containers.
- **nftables** is the modern replacement: same kernel hooks, cleaner
  syntax, atomic rule-set replacement. Debian and Ubuntu ship it, and
  modern `iptables` is often an `iptables-nft` translation layer on top.

```bash
sudo nft list ruleset | head -12
```

```text
table ip filter {
    chain INPUT {
        type filter hook input priority filter; policy accept;
        ct state established,related accept
        iifname "lo" accept
        tcp dport 22 ct state new accept
```

That ruleset is exactly what ufw generated for you. So the practical rule:
**manage the firewall with ufw; read (and recognise) iptables/nftables
when debugging or reading someone else's setup.** Mixing front ends on one
machine is how rules get silently duplicated or contradicted.

:::note
Docker famously bypasses ufw: it inserts its own nat rules so published
container ports (`-p 8080:80`) are reachable even with ufw active. If a
port is open that ufw says is not, check `docker ps` before questioning
your rules.
:::

## Ports you should recognise

| Port | Service | Typical firewall decision |
|---|---|---|
| 22 | SSH | Allow — ideally source-restricted |
| 80 / 443 | HTTP / HTTPS | Allow for public web servers |
| 53 | DNS | Allow only if this machine serves DNS |
| 3306 / 5432 | MySQL / PostgreSQL | Deny publicly; restrict to app servers |

Confirm which of these are actually listening on your machine with
`ss -tulpn` — the full walkthrough is in the server review lesson.

:::exercise Lock down a practice server
On a test machine or VM: set defaults, allow SSH first, enable ufw, then
allow web traffic and verify.

```bash exercise
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw enable
sudo ufw allow 80,443/tcp
sudo ufw status verbose
```

```bash solution
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw enable
sudo ufw allow 80,443/tcp
sudo ufw status verbose
```

The order matters: SSH allow before `enable`, always. Then from another
machine, confirm `ssh` works and a disallowed port does not.
:::

:::quiz
? What is the relationship between netfilter and iptables?
- They are competing alternatives
+ netfilter is the kernel framework; iptables is one userspace tool that drives it
- netfilter is a daemon you start with systemctl
- iptables is a graphical front end for netfilter
> Netfilter provides the packet hooks in the kernel; iptables, nftables and ufw are front ends over it.

? Before running `ufw enable` on a remote server, you must always...
- Disable IPv6
+ Add a rule allowing your SSH connection
- Stop sshd
- Run `ufw reset`
> With default deny incoming, enabling ufw without an SSH allow rule cuts off your own session.

? What does `sudo ufw default deny incoming` do?
- Blocks all packets immediately
+ Sets the policy: any connection attempt not matched by an allow rule is refused
- Denies only the incoming interface
- Enables logging of denied packets
> It is the default policy, not a specific rule — explicit `ufw allow` entries override it.

? Why can a Docker-published port be reachable even with ufw active?
- Docker disables ufw
+ Docker inserts its own NAT rules into nftables/iptables, bypassing ufw's INPUT chain
- Docker only listens on loopback
- ufw cannot filter TCP
> Container port publishing writes forwarding rules directly, which ufw's incoming policy does not cover.
:::

:::checklist
- I can set up ufw: default deny incoming, allow SSH, then enable
- I can allow a port, a port range, or a source-restricted subnet with ufw
- I can explain the netfilter → iptables → nftables → ufw stack
- I can read an nftables ruleset with `nft list ruleset`
- I know the common ports (22, 80/443, 3306, 5432) and the safe posture for each
:::

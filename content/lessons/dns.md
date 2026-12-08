---
title: Why can I ping 8.8.8.8 but not google.com?
summary: Hosts files, resolv.conf, dig and record types — how Linux turns names into addresses, and where the lookup order is decided.
nodes: DNS Resolution
---

If a raw IP works but a name does not, DNS is the suspect. This lesson
covers the whole resolution path on a Linux box: local files, resolvers,
and the commands to interrogate each stage.

## The two local files

Before any DNS server is asked, the system consults local files.
`/etc/hosts` maps names to addresses by hand — perfect for a lab, an
override, or making `db01` resolve before DNS is set up:

```text
127.0.0.1   localhost
192.168.1.20   db01.internal
```

`/etc/resolv.conf` names the DNS servers to query:

```text
nameserver 127.0.0.53
search home.lan
```

`nameserver` entries are tried in order; `search` domains are appended to
bare names (so `ssh db01` can resolve `db01.home.lan`). On modern Ubuntu
you will see `127.0.0.53` — a stub address for **systemd-resolved**, a
local resolver that caches answers and forwards to the real servers.
`resolvectl status` shows what it actually forwards to per link, and
`resolvectl flush-caches` clears its cache.

Which source wins — hosts file or DNS? That is decided in
`/etc/nsswitch.conf`:

```text
hosts:          files resolve [!UNAVAIL=return] dns
```

This line says: check `/etc/hosts` first (`files`), then systemd-resolved,
then plain DNS (older setups read simply `files dns`). If a name is in
`/etc/hosts`, DNS is never asked — a feature (overrides) and a classic
cause of "but it resolves fine everywhere else!"

## Asking DNS directly

`dig` is the diagnostic tool; `host` and `nslookup` are simpler cousins.

```bash
dig example.com
```

```text
;; ANSWER SECTION:
example.com.        86400  IN  A  93.184.215.14
;; Query time: 12 msec
;; SERVER: 127.0.0.53#53(127.0.0.53) (UDP)
```

Read three things: the **ANSWER SECTION** (records with their TTL in
seconds), **Query time** (caching in action — repeated digs are much
faster), and **SERVER** (who answered — here the systemd-resolved stub).
For scripting, skip the ceremony:

```bash
dig +short example.com
dig +short example.com AAAA
dig +short github.com MX
dig +short www.wikipedia.org CNAME
```

```text
93.184.215.14
2606:2800:21f:cb07:6820:80da:af6b:8b2c
140,  github-com.mail.protection.outlook.com.
wikipedia-lb.maps.wikipedia.org.
```

The record types you will meet constantly: **A** (name → IPv4), **AAAA**
(name → IPv6), **CNAME** (alias to another name — always needs a second
lookup to reach an address), **MX** (mail servers, with a priority),
**TXT** (arbitrary text: SPF, DKIM, domain verification), and **NS**
(which servers are authoritative). `dig @1.1.1.1 example.com` queries a
specific server directly — the standard way to test whether a problem is
"my resolver" or "DNS itself".

## Reading a failure

```bash
dig +short does-not-exist.example
```

- `NXDOMAIN` in the output means the name genuinely does not exist — a
  typo, or an expired domain.
- `SERVFAIL`, or a long timeout with no answer, means the *resolution
  chain* is broken: unreachable resolver, blocked port 53, or an upstream
  problem.
- `nslookup example.com` and `host example.com` give terser answers —
  fine for a quick check; `dig` is what you want when things get subtle.

:::note
If names fail but `ping 8.8.8.8` works, DNS is broken somewhere between
you and the root servers. Work inward: `dig @1.1.1.1 example.com` (skip
your resolver), then `dig example.com` (through it), then check
`/etc/resolv.conf` and `resolvectl status`.
:::

:::exercise Add a local name
Make `db01` resolve to `192.168.1.20` on your machine without touching
DNS, then verify both the override and a real lookup.

```bash exercise
echo "192.168.1.20   db01" | sudo tee -a /etc/hosts
getent hosts db01
dig +short example.com A
```

```bash solution
echo "192.168.1.20   db01" | sudo tee -a /etc/hosts
getent hosts db01
dig +short example.com
```

`getent hosts` shows what a real program's lookup returns — it follows
nsswitch, which `dig` does not. That distinction (system lookup vs DNS
query) is the whole lesson in one command pair.
:::

:::quiz
? Which file is consulted first for hostname lookups on a default Debian system?
- /etc/resolv.conf
- The DNS root servers
+ /etc/hosts (per the hosts: line in /etc/nsswitch.conf)
- /etc/hostname
> nsswitch.conf defines the order; `files` (i.e. /etc/hosts) comes before `dns`.

? What does an A record contain?
- A mail server priority
- An alias to another name
+ An IPv4 address for a hostname
- A text string for SPF
> A = IPv4 address, AAAA = IPv6, CNAME = alias, MX = mail.

? Why does the same dig run faster the second time?
- dig caches results in ~/.digrc
+ The answer was cached by systemd-resolved (or an upstream resolver), within the record's TTL
- DNS servers speed up on repeat queries
- The network route was established
> Caching resolvers keep answers for their TTL; dig's Query time shows the difference.

? Your /etc/resolv.conf shows nameserver 127.0.0.53. What is listening there?
- Google's public DNS
+ systemd-resolved, a local caching stub resolver
- The DHCP server
- The router's DNS proxy
> 127.0.0.53 is systemd-resolved's fixed stub address; `resolvectl status` shows its upstreams.
:::

:::checklist
- I can explain the lookup order from `/etc/nsswitch.conf`: hosts file → resolver → DNS
- I can read and edit `/etc/hosts` and `/etc/resolv.conf` for local overrides
- I can look up A, AAAA, CNAME and MX records with `dig +short`
- I can query a specific DNS server with `dig @server` to isolate resolver problems
:::

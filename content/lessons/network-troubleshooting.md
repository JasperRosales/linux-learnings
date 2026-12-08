---
title: The network is down — but which part?
summary: A layered method for network troubleshooting: from loopback out through your gateway to the internet, then ports, routes and firewalls.
nodes: ICMP | ping | traceroute | netstat
---

"Can't connect" is not a diagnosis. The fix is a method: test the network
layer by layer, from the inside out, and let the first failing layer tell
you where the problem lives.

## The method: work outward

Each step tests exactly one more layer than the previous. Stop at the
first failure — that is where the problem is.

```bash
ping -c 3 127.0.0.1
```

Loopback. This never leaves the machine, so it tests only your local IP
stack. If it fails, the problem is your own TCP/IP setup (rare — but is
the interface even up? Check `ip a`).

```bash
ping -c 3 192.168.1.1
```

Your default gateway (find it with `ip route`). This tests your link:
cable, Wi-Fi, switch, and basic IP configuration. Gateway fails but
loopback works → physical layer or local addressing; `ip neigh` showing
the gateway as `FAILED` or `INCOMPLETE` means it isn't answering at the
Ethernet level at all.

```bash
ping -c 3 8.8.8.8
```

A public IP (Google DNS — memorise it). This tests routing beyond your
network: your router's upstream, your ISP. Gateway answers but 8.8.8.8
does not → the problem is upstream of you; `traceroute` will show where
the path stops.

```bash
dig +short google.com
```

DNS. Names failing while pings work (or vice versa) distinguishes DNS
problems from connectivity problems — the step people forget, and the
reason "the internet is down" so often turns out to be "my resolver is
broken". If `dig @1.1.1.1 google.com` works but plain `dig` doesn't, your
local resolver is the culprit (check `/etc/resolv.conf`,
`resolvectl status`).

## Reading the path with traceroute and mtr

```bash
traceroute 8.8.8.8
```

```text
 1  gateway.home.lan (192.168.1.1)   0.4 ms  0.3 ms  0.3 ms
 2  isp-gw.example.net (81.2.44.1)   8.1 ms  7.9 ms  8.2 ms
 3  core1.example.net (81.2.44.65)  10.3 ms  10.1 ms  12.7 ms
 4  * * *
 5  dns.google (8.8.8.8)            11.0 ms 10.8 ms 11.2 ms
```

Each line is one router hop with round-trip times. A single `* * *` line
is usually just a router declining to answer, not a fault — judge by
whether later hops still respond. The telling pattern: hops answer fine
until one hop, after which *everything* fails. That hop is where your
path breaks. (`sudo apt install traceroute`.)

`mtr` is traceroute plus live statistics — it refreshes continuously and
shows loss percentage per hop, turning "is it slow?" into data. A report:
`mtr -rw -c 20 8.8.8.8` (20 cycles).

## When ping works but the app doesn't

Layer 3 is fine; the problem is a port, a process, or a firewall.

```bash
ss -tulpn | head
curl -I http://localhost:8080
```

`ss -tulpn` is the modern replacement for **netstat** (`netstat -tulpn`
still works, but needs the `net-tools` package): what is listening, on
which address, owned by which process. Three classic discoveries:

1. **Nothing is listening** on the port — the service isn't running.
   `systemctl status <service>`.
2. It listens on `127.0.0.1` only — unreachable from other machines by
   design; fix the service's bind address.
3. It listens on `0.0.0.0` — then a firewall is the next suspect:
   `sudo ufw status` (and remember Docker's bypass from the firewall
   lesson).

`curl -I` grabs only HTTP headers — the fastest "is this service alive?"
check, from any host. Working from the server itself but not from
outside (`curl -I localhost:8080` vs `curl -I server:8080`) is a firewall
or bind-address problem, almost by definition.

:::note
ping uses **ICMP** (Internet Control Message Protocol), not TCP or UDP —
a control protocol riding alongside IP. Some hosts and networks block
ICMP, so "ping fails" does not always mean "host is down": follow with a
protocol-appropriate check (`curl -I`, or `nc -zv host 22`).
:::

:::exercise Diagnose a staged failure
Have a partner (or your own VM) break one thing: unplug, wrong gateway,
stopped service, or blocked port. Run the method and name the broken
layer before you fix anything.

```bash exercise
ip a
ping -c 3 127.0.0.1
ping -c 3 $(ip route | awk '/default/ {print $3; exit}')
ping -c 3 8.8.8.8
dig +short google.com
```

```bash solution
ip a
ping -c 3 127.0.0.1
ping -c 3 $(ip route | awk '/default/ {print $3; exit}')
ping -c 3 8.8.8.8
dig +short google.com
ss -tulpn | grep -E ":(80|443|22)"
```

The first failing command names the layer: local stack → link → routing
→ DNS. Then `ss`/`curl`/firewall checks for service-level faults.
:::

:::quiz
? What does it mean if ping to the gateway fails but loopback works?
- DNS is broken
+ Your local link or local IP configuration is faulty
- The internet is down
- The target host blocks ICMP
> Loopback proves the stack; the gateway hop adds the physical link and local addressing. That's where it failed.

? Why does `ping 8.8.8.8` succeed while `dig google.com` fails?
- 8.8.8.8 is closer
+ Connectivity is fine but DNS resolution is broken
- ICMP and DNS use different cables
- dig only works as root
> Raw IP reaches the internet but names don't resolve — a resolver problem, not a routing one.

? What is the modern replacement for `netstat -tulpn`?
- `ifconfig -a`
- `lsof -i`
+ `ss -tulpn`
- `route -n`
> ss (from iproute2) shows the same listening sockets and owning processes, faster and always installed.

? What does a single `* * *` line in traceroute output mean?
- The path is broken there
+ That hop didn't answer ICMP, which many routers simply don't do — later hops may still respond
- The target dropped the packet
- Your DNS is failing
> Judge by what happens after: consistent failure from one hop onward marks the break.
:::

:::checklist
- I can run the outward method: loopback → gateway → public IP → DNS
- I can name what each step tests and what a failure at each implies
- I can read traceroute output and spot where a path breaks
- I can check listening sockets and bind addresses with `ss -tulpn`
- I can distinguish a down service, a wrong bind address, and a firewall block
:::

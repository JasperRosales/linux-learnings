---
title: Your first terminal session
summary: Open a terminal, decode the prompt, run your first commands, and pick up the man-page habit that will answer every future question.
nodes: Basic Commands
---

Everything in this course happens in a terminal. On Ubuntu press `Ctrl+Alt+T` or launch **Terminal** from the applications menu. On a server you reach it over SSH; on Windows, WSL2 gives you a real Ubuntu shell. Open one now — you will spend the rest of this course there.

## Reading the prompt

A fresh terminal looks something like this:

```text
asper@web1:~$
```

It is denser than it looks:

| Part | Meaning |
|---|---|
| `asper` | Your username — who you are logged in as |
| `web1` | The machine's hostname — which computer you are on |
| `~` | Your current directory; `~` is shorthand for your home directory, `/home/asper` |
| `$` | You are an ordinary user. A `#` instead would mean you are root |

The prompt is the shell saying "ready — type a command"; nothing runs until you press **Enter**. If a line is half-typed and you want out, `Ctrl+C` gives you a fresh prompt.

:::note
The prompt's exact format is customisable via the `PS1` variable, so yours may show extras like git branches. The `user@host:dir$` shape is the Ubuntu default and the one you will meet on every server.
:::

## First commands

Type each of these, pressing Enter after each:

```bash
whoami
hostname
date
uname -a
```

which prints, on a machine named `web1`:

```text
asper
web1
Tue Dec  8 10:14:32 UTC 2026
Linux web1 6.8.0-51-generic #52-Ubuntu SMP ... x86_64 GNU/Linux
```

- `whoami` tells you your effective username — vital before doing anything destructive.
- `hostname` names the machine, so you never confuse your laptop with the production server.
- `date` shows the system clock; servers with wrong clocks cause genuinely bizarre bugs.
- `uname -a` reports kernel name, hostname, kernel version, build details and architecture — `x86_64` means a 64-bit Intel/AMD CPU; on a Raspberry Pi you would see `aarch64`. When something is "acting weird", this is the first thing to check.

And the classic, which shows the shell expanding things before the command runs:

```bash
echo "Hello, $USER on $(hostname)"
```

```text
Hello, asper on web1
```

`echo` just prints its arguments — but the shell replaced `$USER` and `$(hostname)` with real values first. You will learn exactly how in the shell lessons.

## The habit that matters most: man and --help

From today, make this your reflex: before asking anyone how a command works, check its manual.

```bash
man date
```

```text
DATE(1)                        User Commands

NAME
       date - print or set the system date and time

SYNOPSIS
       date [OPTION]... [+FORMAT]...
...
```

Navigate with arrows or `j`/`k`, search with `/`, quit with `q`. The `(1)` means "manual section 1" — user commands. Other sections cover system calls (2), devices (4) and file formats (5); `man 5 passwd` shows the password-file format, not the command. Some tools, especially newer ones, are better summarised by their `--help` flag, which prints a quick option summary instead of a full page:

```bash
date --help
```

:::help
Most man pages end with an **EXAMPLES** or **SEE ALSO** section. Reading the synopsis and examples takes thirty seconds and usually answers the question outright. Keep the habit up and you will rarely need a web search for command usage.
:::

:::exercise Interrogate your machine
Use the commands from this lesson to find your username, your hostname, your kernel version, and the current date. Then open `man uname` and find the flag that prints *only* the kernel release.

```bash exercise
whoami
# ...now the rest: hostname, date, uname -a,
# and the man page for the kernel-release-only flag
```

```bash solution
whoami
hostname
date
uname -a
man uname   # the -r flag prints only the kernel release
uname -r
```
:::

:::quiz
? In the prompt `asper@web1:~$`, what does the `~` stand for?
- The root directory, `/`
+ Your home directory, `/home/asper`
- The terminal's title
- A command that hasn't run yet
> `~` is shell shorthand for the current user's home directory.

? What does a prompt ending in `#` instead of `$` tell you?
- The last command failed
+ You are running as root
- You are in a subdirectory
- The shell is busy
> A `#` prompt means superuser; `$` means an ordinary user.

? Which command prints the kernel version and architecture?
- `hostname`
- `whoami`
+ `uname -a`
- `date`
> `uname -a` reports kernel name, version, build and architecture in one line.

? How do you quit a man page?
- `Ctrl+C`
- `exit`
+ `q`
- `Esc` twice
> Man pages open in a pager; `q` quits it and returns you to the prompt.
:::

:::checklist
- I can open a terminal and interpret every part of `user@host:~$`
- I can use `whoami`, `hostname`, `date` and `uname -a` to describe the session I am in
- I can open a man page, search it with `/`, and quit with `q`
- My reflex when unsure about a command is `man` or `--help` before a web search
:::

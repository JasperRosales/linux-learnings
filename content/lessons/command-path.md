---
title: Where commands come from (PATH)
summary: which, type and whereis reveal how the shell finds a command, what "command not found" really means, how to add ~/bin to PATH, and where to look for help.
nodes: Command Path | Command Help
---

You type `ls` and it runs. But `ls` is a file on disk — how did the shell find it? The answer is the `PATH` variable, and understanding it explains a whole family of mysteries, from "command not found" to "why does this script run a different python than mine?"

## How the shell finds a command

When you type a name that is not a shell builtin, alias or function, bash searches each directory listed in `$PATH`, left to right, for an executable file with that name. The first match wins.

```bash
echo $PATH
```

```text
/home/asper/.local/bin:/usr/local/bin:/usr/bin:/bin:/usr/local/games:/usr/games
```

Directories are separated by `:`. Notice your `~/.local/bin` comes *first* — anything you install there shadows a system command of the same name. That is a feature (`pip install --user` puts scripts there) and occasionally a trap.

## which, type and whereis

```bash
which ls
```

```text
/usr/bin/ls
```

`which` prints the path of the executable that would run. If it prints nothing and exits non-zero, no executable by that name is on your PATH.

`which` misses shell builtins and aliases — `which cd` finds nothing, because `cd` is a builtin. For the full truth, use `type`:

```bash
type cd
type ls
type ll
```

```text
cd is a shell builtin
ls is aliased to `ls --color=auto'
ll is aliased to `ls -alF'
```

```bash
type -a ls
```

```text
ls is aliased to `ls --color=auto'
ls is /usr/bin/ls
```

`type` reports exactly how the shell will interpret a name — alias, function, builtin or file — and `-a` lists every match in lookup order. Make `type` your first reflex when a command behaves unexpectedly.

`whereis` is a different question: it searches standard locations for the binary, its source, and its man page:

```bash
whereis ls
```

```text
ls: /usr/bin/ls /usr/share/man/man1/ls.1.gz
```

## "command not found"

```bash
docker ps
```

```text
bash: docker: command not found
```

Exactly one thing has happened: bash looked through every directory in `$PATH` and found no executable called `docker`. The causes, in order of likelihood:

1. **Not installed.** Install it (`apt install docker.io`) — Ubuntu helpfully suggests the package owning the name.
2. **Installed but off PATH** — e.g. under `/opt/tool/bin`. Either add that directory to PATH or call it by full path.
3. **Typo or case mistake** — `Docker` is not `docker`.
4. **Wrong machine or wrong user** — a tool added to *your* `.bashrc` is missing for root.

Diagnose with `echo $PATH`, then `ls` the directory you expected it in.

## Adding ~/bin to your PATH

A traditional convention: put your own scripts in `~/bin`, and they become commands. Add this to `~/.bashrc`:

```bash
export PATH="$HOME/bin:$HOME/.local/bin:$PATH"
```

Then reload and use it:

```bash
source ~/.bashrc
mkdir -p ~/bin
```

Write a tiny script to prove it works:

```bash
nano ~/bin/hello
```

with contents:

```text
#!/bin/bash
echo "Hello, $USER!"
```

Make it executable and run it by bare name:

```bash
chmod +x ~/bin/hello
hello
```

```text
Hello, asper!
```

:::warning
Never put `.` (the current directory) on your PATH, and never prepend a writable-by-everyone directory ahead of system ones. A hostile directory earlier in PATH can shadow `ls` or `sudo` with a malicious program.
:::

## Getting help with commands

The `man` pages are organised into numbered **sections**. Section 1 is user commands, 2 is kernel system calls, 3 is library functions, 5 is file formats, 8 is admin commands. The number matters when names collide:

```bash
man passwd
```

shows the *command* (section 1), while

```bash
man 5 passwd
```

shows the *file format* of `/etc/passwd` (section 5). `man -k keyword` (same as `apropos`) searches all pages for a keyword when you do not know the command's name.

For a quick summary rather than a full page, use `--help`:

```bash
ls --help | head -20
```

```text
Usage: ls [OPTION]... [FILE]...
List information about the FILEs (the current directory by default).
Sort entries alphabetically if none of -cftuvSUX nor --sort is specified.

Mandatory arguments to long options are mandatory for short options too.
  -a, --all                  do not ignore entries starting with .
  -A, --almost-all           do not list implied . and ..
...
```

And if the man page feels too dense, the third-party `tldr` tool shows practical examples first (`apt install tldr`, then `tldr tar`).

:::exercise Find your commands
Use `type` to classify five commands: one builtin, one alias, one executable file, one function if you have any, and one that does not exist. Then create `~/bin/greet`, make it executable, and run it without a path.

```bash exercise
type cd
type ll
type ls
nonesuch
mkdir -p ~/bin
# create ~/bin/greet, chmod +x, then run: greet
```

```bash solution
type cd            # builtin
type ll            # alias
type ls            # file, /usr/bin/ls
nonesuch           # command not found
mkdir -p ~/bin
printf '#!/bin/bash\necho "Hi, $USER"\n' > ~/bin/greet
chmod +x ~/bin/greet
greet
```
:::

:::quiz
? What does bash do to resolve a command name?
- Downloads it from the internet
+ Searches each PATH directory in order for an executable of that name
- Asks the kernel to find it anywhere on disk
- Searches only /bin
> PATH is a `:`-separated list checked left to right; first match wins.

? Which command reports aliases, builtins, functions *and* files?
- `which`
+ `type`
- `whereis`
- `locate`
> `which` only finds executables; `type` shows how the shell will interpret the name.

? `bash: docker: command not found` means:
- Docker is broken
+ No executable named docker exists in any PATH directory
- You lack permission
- The docker daemon is not running
> The message is purely about PATH lookup — the daemon and permissions are irrelevant here.

? Why does `man 5 passwd` differ from `man passwd`?
- Section 5 is the French translation
+ Section 1 documents the command; section 5 documents the /etc/passwd file format
- Section 5 is older
- It does not differ
> Man pages share names across sections; the number selects which page you get.
:::

:::checklist
- I can explain how bash uses `$PATH` to find commands, in order
- I can use `type` to tell apart aliases, builtins and executables, and `which`/`whereis` for file paths
- I can diagnose "command not found" by checking installation, typos and PATH
- I can add `~/bin` to my PATH and run my own script as a command
- I can pick the right help: `man` (full), `man 5 file` (formats), `--help` (quick), `tldr` (examples)
:::

---
title: Finding your way around the filesystem
summary: pwd, ls and cd are the three commands you will type most often. Learn their essential flags, Tab completion, and history so you never feel lost.
nodes: Basic Commands
---

You are at a prompt. Where are you, what is here, and how do you get somewhere else? Three commands answer all of it.

## Where am I, and what is here?

```bash
pwd
ls
ls -lah
```

```text
/home/asper
Documents  Downloads  Music  Pictures  Public  Templates  Videos
```

`pwd` — print working directory — shows the full absolute path. The filesystem is a single tree rooted at `/`; `/home/asper` means the `asper` directory inside `home` inside the root. There is no `C:\` or `D:\`; there is only `/`.

Bare `ls` lists names only. The useful flags: `-l` (long) shows permissions, owner, size and modified time; `-h` makes sizes human-readable (`4.0K` instead of `4096`); `-a` includes hidden files, whose names start with `.`. With `-lah` the same directory shows:

```text
drwxr-xr-x  2 asper asper 4.0K Dec  8 10:00 .config
drwxr-xr-x  2 asper asper 4.0K Dec  8 10:00 .ssh
-rw-r--r--  1 asper asper  220 Dec  8 09:58 .bashrc
-rw-r--r--  1 asper asper 3.7K Dec  8 09:58 .profile
...
```

Every user directory has hidden "dotfiles" — configuration for your shell, editor, SSH keys and more. They are hidden by default because you edit them, not list them.

## Moving around: cd

`cd` takes an **absolute path** (starts with `/`) or a **relative path** (does not). The essential shorthands:

| Path | Where it goes |
|---|---|
| `~` | Your home directory (`/home/asper`) |
| `..` | The parent directory |
| `.` | The current directory (useful inside commands) |
| `-` | The previous directory you were in |

```bash
cd /etc
pwd
cd ~
pwd
cd /var/log
cd -
pwd
```

```text
/etc
/home/asper
/home/asper
```

The last output shows `-` in action: it toggles between the two most recent directories — immensely useful when editing a config in `/etc` and checking its effect back home.

Relative paths chain `..` to climb the tree:

```bash
mkdir -p ~/projects/linux
cd ~/projects/linux
cd ../..
pwd
```

```text
/home/asper
```

Each `..` steps up one level; `../..` steps up two.

## Tab completion — your fastest typing

Start typing a path and press **Tab**; the shell completes as much as is unique. `cd /et<Tab>` becomes `cd /etc/`. With several matches, press Tab twice to list them:

```bash
cd /h<Tab><Tab>
```

```text
home/  host.conf  hostname
```

Type one more letter and Tab finishes the rest. **Always use Tab** — it prevents typos and teaches you the tree as you go.

## Command history — do not retype

The shell remembers hundreds of commands: **Up/Down arrows** walk backward and forward; `history` shows the numbered list; `!n` reruns entry `n`; and `Ctrl+R` searches interactively — type to narrow, `Enter` to run, `Ctrl+R` again for older matches.

```bash
history | tail -5
!42
```

```text
   42  cd /var/log
   43  ls -l
   44  cd -
   45  history
   46  history | tail -5
```

Here `!42` reruns `cd /var/log`.

:::help
`Ctrl+R` is the single most effective history feature. Hold `Ctrl`, tap `R`, then type part of a command you ran yesterday — it appears instantly. Press `Enter` to run it or `Ctrl+R` again to cycle further back.
:::

:::exercise Tour the tree
Starting from your home directory, use `cd`, `ls -la` and `pwd` to visit `/etc`, `/var/log` and `/tmp`, then return home with `cd -`. At each stop, note one hidden file you see.

```bash exercise
cd /etc
ls -la
# visit /var/log and /tmp, then cd - back home
```

```bash solution
cd /etc && ls -la
cd /var/log && ls -la
cd /tmp && ls -la
cd -
```
:::

:::quiz
? What does `ls -la` show that `ls` does not?
- Only directories
+ Hidden files and long format
- Files sorted by size
- Files modified today
> `-a` includes dotfiles; `-l` adds permissions, owner, size and time.

? In `cd`, what does `..` mean?
- The root directory
- Your home directory
+ The parent directory
- The previous directory
> `..` is one level up. `~` is home, `-` is previous, `/` is root.

? Which key triggers Tab completion?
- `Enter`
- `Space`
+ `Tab`
- `Esc`
> Press Tab once to complete uniquely, twice to list alternatives.

? What does `Ctrl+R` do at the prompt?
- Clears the screen
- Repeats the last command
+ Searches command history interactively
- Opens the man page for the current command
> Type after `Ctrl+R` to filter history; press Enter to run the match.
:::

:::checklist
- I can use `pwd` to confirm my location and `ls -la` to see everything in a directory
- I can navigate with absolute paths, relative paths, and the shorthands `~`, `.`, `..`, `-`
- I use Tab completion for every path I type
- I can walk history with arrow keys and search it with `Ctrl+R`
:::

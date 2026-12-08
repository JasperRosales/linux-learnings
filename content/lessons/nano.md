---
title: nano — the editor that gets out of your way
summary: Open, type, save (Ctrl+O), exit (Ctrl+X), cut/paste, search (Ctrl+W). Nano is always installed and always simple — use it for quick edits.
nodes: Nano
---

`nano` is the "just works" editor. It is installed on every Debian/Ubuntu system, shows its shortcuts at the bottom, and does not have modes. When you need to edit a config file *now*, this is the one.

## Opening a file

```bash
nano /etc/hostname
```

```text
GNU nano 7.2                /etc/hostname                                
web1                                                                    










                                                                        
^G Help  ^O Write Out  ^W Where Is  ^K Cut Line  ^U Paste  ^C Location
^X Exit  ^J Justify   ^R Insert    ^T To Spell  ^/ Replace  ^_ Go To Line
```

The bottom two lines are your cheat sheet. `^` means `Ctrl`. So `^O` is `Ctrl+O`, `^X` is `Ctrl+X`.

If the file does not exist, `nano newfile.txt` creates it when you save.

## The essential workflow

| Action | Keystroke |
|---|---|
| Move cursor | Arrow keys, `Home`, `End`, `PgUp`, `PgDn` |
| Type text | Just type — you are always in insert mode |
| Save | `Ctrl+O` (Write Out), press `Enter` to confirm filename |
| Exit | `Ctrl+X` |
| Save and exit | `Ctrl+O`, `Enter`, `Ctrl+X` |
| Abandon changes | `Ctrl+X`, press `N` when asked |

No command mode, no insert mode, no escaping. Type, save, leave.

## Cut, copy, paste

Nano works with **lines**, not characters.

- `Ctrl+K` — cut the current line (or selected region) into the cut buffer
- `Ctrl+U` — paste (uncut) the buffer at the cursor
- Repeat `Ctrl+K` to cut multiple lines; they accumulate in the buffer and paste together

To select a region: `Ctrl+^` (mark start), move cursor, `Ctrl+K` to cut the selection.

## Search and replace

- `Ctrl+W` — search forward (Where Is). Type text, `Enter`. `Ctrl+W` again for next match.
- `Ctrl+\` — search and replace. Prompts for search text, replacement text, then asks per match (`Y`/`N`/`A` for all).

## Useful flags

```bash
nano -l /var/log/syslog      # show line numbers
nano -c /etc/ssh/sshd_config # constantly show cursor position
nano -m                      # enable mouse (click to place cursor, drag to select)
nano -i                      # auto-indent new lines
```

`nano -l` is especially handy for config files where error messages cite line numbers.

## When to choose nano

- Quick config edits (`/etc/fstab`, `/etc/ssh/sshd_config`, `.bashrc`)
- Writing a short script or note
- Any time you do not want to think about the editor
- Remote SSH sessions where terminal latency makes modal editors frustrating

## When not to choose nano

- Large files (it loads the whole file into memory)
- Complex refactoring, multi-file projects, syntax-aware editing
- When you need macros, splits, git integration, LSP — that is `vim` or an IDE

:::note
Nano's config lives at `/etc/nanorc` (system) and `~/.nanorc` (user). You can enable syntax highlighting, set tab width, bind keys, and more. The default Ubuntu `nanorc` already includes syntax files for common languages.
:::

:::exercise Edit a config file
Open `/etc/hosts` with nano, add a comment line at the end with today's date, save, and exit. Then verify with `cat`.

```bash exercise
nano /etc/hosts
# add a line like: # Edited on Dec 8 2026
# save with Ctrl+O, Enter, exit with Ctrl+X
cat /etc/hosts
```

```bash solution
nano /etc/hosts
# type: # Edited on Dec 8 2026
# Ctrl+O, Enter, Ctrl+X
cat /etc/hosts
```
:::

:::quiz
? How do you save a file in nano without exiting?
- `Ctrl+S`
+ `Ctrl+O`
- `Ctrl+W`
- `Ctrl+X`
> `Ctrl+O` (Write Out) saves; `Ctrl+X` exits.

? What does `Ctrl+K` do?
- Copies the current line
+ Cuts the current line into the cut buffer
- Deletes the character under the cursor
- Opens the help screen
> `Ctrl+K` cuts a line; `Ctrl+U` pastes it back. Multiple `Ctrl+K`s accumulate.

? How do you search for text in nano?
- `Ctrl+F`
+ `Ctrl+W`
- `Ctrl+S`
- `Ctrl+/`
> `Ctrl+W` (Where Is) prompts for search text. Press `Ctrl+W` again for next match.

? Which flag shows line numbers in nano?
- `-n`
+ `-l`
- `-c`
- `-m`
> `nano -l file` displays line numbers in the left margin.
:::

:::checklist
- I can open any file with `nano path/to/file`
- I can type text, save with `Ctrl+O`, and exit with `Ctrl+X`
- I can cut lines with `Ctrl+K` and paste with `Ctrl+U`
- I can search with `Ctrl+W` and replace with `Ctrl+\`
- I know when nano is the right tool and when to reach for vim
:::

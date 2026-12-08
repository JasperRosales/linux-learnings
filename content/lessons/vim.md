---
title: vim — the editor that is everywhere
summary: Modes, i/Esc/:wq, navigation (hjkl, gg, G, 0, $), deleting (dd, dw, x), undo (u), search (/), quit without saving (:q!). Learn the basics so you are never stuck on a server without your editor.
nodes: Vim
---

`vim` (Vi IMproved) is installed on essentially every Unix-like system — minimal containers, embedded devices, ancient servers. It has a learning cliff, but the basics fit on one page. Once they are muscle memory, you can edit anything, anywhere.

## The modal difference

Vim starts in **Normal mode**. Keys are commands, not text. Press `i` to enter **Insert mode** — now keys type text. Press `Esc` to return to Normal mode. There is also **Visual mode** (`v`, `V`, `Ctrl+V`) for selecting text, and **Command-line mode** (`:`) for file operations.

```
Normal ──i──▶ Insert
   ▲           │
   │           Esc
   └───────────┘
```

If you are ever lost: press `Esc` a few times. You will be back in Normal mode.

## Open, edit, save, quit

```bash
vim /etc/hostname
```

| Goal | Keys (in Normal mode) |
|---|---|
| Enter insert mode at cursor | `i` |
| Enter insert mode after cursor | `a` |
| New line below, enter insert | `o` |
| New line above, enter insert | `O` |
| Save | `:w` + `Enter` |
| Save and quit | `:wq` or `:x` |
| Quit without saving | `:q!` |
| Force quit all | `:qa!` |

`:` enters Command-line mode. The command appears at the bottom; press `Enter` to run it. `:wq` writes and quits. `:q!` discards changes and quits — the escape hatch.

## Navigation (stay in Normal mode)

| Move | Keys |
|---|---|
| Left, down, up, right | `h`, `j`, `k`, `l` |
| Word forward / back | `w` / `b` |
| End of word | `e` |
| Line start / end | `0` / `$` |
| First / last line of file | `gg` / `G` |
| Line *n* | `:n` + `Enter` or `nG` |
| Page down / up | `Ctrl+F` / `Ctrl+B` |
| Half page down / up | `Ctrl+D` / `Ctrl+U` |

`hjkl` keeps your fingers on home row. Arrow keys work too, but `hjkl` is faster once automatic.

## Deleting and changing

| Action | Keys |
|---|---|
| Delete character under cursor | `x` |
| Delete word (from cursor) | `dw` |
| Delete line | `dd` |
| Delete *n* lines | `ndd` (e.g., `3dd`) |
| Change word (delete + insert) | `cw` |
| Change line | `cc` |
| Change to end of line | `c$` or `C` |

Deleted text goes into the **unnamed register** — paste it with `p` (after cursor) or `P` (before cursor).

## Undo and redo

| Action | Keys |
|---|---|
| Undo | `u` |
| Redo | `Ctrl+R` |

Vim's undo tree is deep — you can undo hundreds of changes.

## Search

| Action | Keys |
|---|---|
| Search forward | `/pattern` + `Enter` |
| Search backward | `?pattern` + `Enter` |
| Next match | `n` |
| Previous match | `N` |
| Highlight matches | `:set hlsearch` |
| Clear highlight | `:nohlsearch` or `:noh` |

Search uses regular expressions. `/\<word\>` matches whole words only.

## A survival session

```bash
vim test.txt
```

1. Press `i`, type `hello world`, press `Esc`
2. Press `o`, type `second line`, press `Esc`
3. Press `gg` to go to top
4. Press `/world`, `Enter` — cursor lands on `world`
5. Press `cw`, type `vim`, press `Esc` — line becomes `hello vim`
6. Press `:wq`, `Enter` — file saved, you are back at the prompt

```bash
cat test.txt
```

```text
hello vim
second line
```

## Why vim is everywhere

- **POSIX guarantees `vi` exists.** Vim is the de facto `vi` on Linux.
- **No dependencies.** Runs in 2 MB, no GUI libraries, no runtime.
- **Works over terrible SSH.** Every keystroke is a single byte; latency does not break it.
- **Scriptable.** `.vimrc` configures everything; plugins add LSP, git, fuzzy finders.
- **Modal editing scales.** Once Normal mode is reflex, complex edits become a handful of keystrokes.

:::note
`vim.tiny` (the minimal build) lacks some features like `+clipboard` and `+python3`. On Ubuntu, `vim` (not `vim-tiny`) is the full build. Your `.vimrc` lives at `~/.vimrc`; a starter:

```vim
set number relativenumber
set expandtab shiftwidth=4 tabstop=4
set hlsearch incsearch ignorecase smartcase
set mouse=a
syntax on
```
:::

:::exercise Edit and save
Create a file with vim, add three lines, delete the middle one, undo, search for a word, then save and quit.

```bash exercise
vim ~/vim-practice.txt
# i - insert three lines - Esc
# dd - delete middle line
# u - undo
# /search - n/N
# :wq
cat ~/vim-practice.txt
```

```bash solution
vim ~/vim-practice.txt
# i
# line one
# line two
# line three
# Esc
# gg (to top)
# j (to line two)
# dd
# u
# /two
# :wq
cat ~/vim-practice.txt
```
:::

:::quiz
? Vim starts in which mode?
- Insert mode
+ Normal mode
- Visual mode
- Command-line mode
> You are in Normal mode on launch. Press `i` to enter Insert mode.

? How do you delete an entire line in Normal mode?
- `x`
- `dw`
+ `dd`
- `D`
> `dd` deletes the current line. `x` deletes one character; `dw` deletes a word; `D` deletes to end of line.

? What does `u` do in Normal mode?
- Updates the file
+ Undoes the last change
- Moves up one line
- Enters insert mode above
> `u` undoes. `Ctrl+R` redoes.

? How do you quit vim *without* saving changes?
- `:q`
- `:wq`
+ `:q!`
- `:qa`
> `:q!` forces quit and discards changes. `:q` refuses if there are unsaved changes.
:::

:::checklist
- I can open a file with `vim`, enter insert mode with `i`, and return to Normal mode with `Esc`
- I can save and quit (`:wq`), and quit without saving (`:q!`)
- I can navigate with `hjkl`, `gg`, `G`, `0`, `$`, `w`, `b`
- I can delete with `x`, `dd`, `dw` and undo with `u`
- I can search with `/` and `?`, and cycle with `n`/`N`
:::

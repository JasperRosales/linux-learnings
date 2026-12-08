---
title: Your first shell script
summary: Turn the commands you already know into files: the shebang, making scripts executable, variables, quoting, arguments, and reading input.
nodes: Shell Programming | Literals | Variables
---

You have been typing commands one at a time for most of this course. A **shell script** is just a file of those same commands, run top to bottom.

## The shebang and running a script

Start a script with a **shebang**: `#!` plus the absolute path of the interpreter. Without it the kernel guesses `/bin/sh` — dash on Debian, which lacks bash's features. Always write it:

```bash
printf '#!/bin/bash\necho "Hello, $USER. Today is $(date +%%A)."\n' > hello.sh
chmod +x hello.sh
./hello.sh
```

which prints:

```text
Hello, asper. Today is Tuesday.
```

`chmod +x` grants execute permission — without it `./hello.sh` fails with "Permission denied". Three ways to run a script: `./hello.sh` starts a fresh bash via the shebang (variables and `cd` inside cannot touch your shell); `bash hello.sh` names the interpreter, so shebang and execute bit are ignored; `source hello.sh` runs the commands **in your current shell**, so changes persist — use it for `~/.bashrc`, not for scripts with side effects.

## Variables and quoting

Assign with no spaces around `=`. Prefer `${NAME}` when the name runs into other text, `$(...)` to capture output, `$?` for the last command's exit status (0 = success):

```bash
name=asper
echo "backup_${name}old"     # unambiguous
echo "backup_$nameold"       # bash reads $nameold — empty!
```

which prints `backup_asperold` and then `backup_` — the `$nameold` expansion is empty.

Variables are local to the script; `export VAR=value` lets child processes inherit them, and `readonly DEST=/var/backups` forbids reassignment. Quoting decides whether a script is safe: `"$var"` expands and keeps spaces intact (the default choice), `'$var'` expands **nothing**, and `$(cmd)` substitutes the command's output — never the old backtick form. The classic bug: `rm $file` when `$file` is `my report.txt` deletes `my` and `report.txt` as two arguments. Quote every expansion: `rm "$file"`.

## Arguments and input

Scripts get arguments as `$1`, `$2`, ... with `$#` the count, `"$@"` all arguments intact, `$0` the script's name. Use `read` to ask the person running it:

```bash
#!/bin/bash
# greet.sh NAME [GREETING]
[ $# -eq 0 ] && { echo "usage: $0 NAME"; exit 1; }
greeting=${2:-Hello}        # use $2, or Hello if unset
echo "$greeting, $1"
read -rp "Deploy to production? [y/N] " answer
[ "$answer" = "y" ] && echo deploying || echo aborted
```

`exit 1` gives a non-zero status so callers know the script failed. In `read -rp "prompt" var`, `-p` prints the prompt and `-r` stops backslash mangling — always use it; add `-s` for secrets. Watch out for one Windows artefact: a script edited there fails with `bad interpreter` because CRLF line endings make the shebang `#!/bin/bash\r` — fix with `sed -i 's/\r$//' hello.sh`.

## Exercise: system report script

Write `report.sh` that takes a directory as `$1` and reports how many entries it holds and how much space it uses.

```bash exercise
#!/bin/bash
____ # if $1 is missing, print usage and exit 1
dir=$1
count=$(ls -A "$dir" | ____)
size=$(du -sh "$dir" | ____)
echo "$dir: $count entries, $size"
```

```bash solution
#!/bin/bash
[ $# -ne 1 ] && { echo "usage: $0 DIR"; exit 1; }
dir=$1
count=$(ls -A "$dir" | wc -l)
size=$(du -sh "$dir" | awk '{print $1}')
echo "$dir: $count entries, $size"
```

:::quiz
? What does the shebang line `#!/bin/bash` do?
- It is a comment the shell ignores
- It makes the file executable
+ It tells the kernel which interpreter to use when the file is executed
- It tells bash to print each command
> When you execute the file, the kernel reads the shebang and starts `/bin/bash` with the script as its argument.

? A variable `$file` contains `my report.txt`. What does `rm $file` do?
- Deletes the single file `my report.txt`
- Fails with a syntax error
+ Tries to delete `my` and `report.txt` as two separate files
- Asks for confirmation first
> Unquoted expansions undergo word splitting, so the space splits the value into two arguments.

? What is the difference between `bash script.sh` and `./script.sh`?
- `./script.sh` runs in your current shell
+ `./script.sh` uses the shebang and needs execute permission; `bash script.sh` forces bash and needs neither
- `bash script.sh` is faster
- There is no difference at all
> `./script.sh` execs the interpreter named in the shebang, requiring the +x bit; `bash script.sh` names the interpreter directly.
:::

:::checklist
- I can write a script with a shebang and run it with `chmod +x` and `./`
- I can explain the difference between `./script.sh`, `bash script.sh` and `source script.sh`
- I can use `$1` `$#` `"$@"` and `$?` in a script
- I can explain single vs double quoting and always quote variable expansions
- I can prompt for input with `read -rp` and give scripts exit statuses
:::

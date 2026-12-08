---
title: How do I pause, resume, and run processes in the background?
summary: The shell job table — &, Ctrl+Z, jobs, fg and bg — plus nohup, disown, and how nice and renice shape priorities.
nodes: Background / Foreground Processes | Process Priorities
---

Every command you run takes over the terminal as a **foreground** job: it gets your input and its output goes to your screen. The shell also tracks **background** jobs in a job table, and lets you move processes between the two.

## Starting and suspending jobs

Append `&` to run a command immediately in the background; press `Ctrl+Z` to suspend the foreground job instead:

```bash
sleep 600 &
```

```text
[1] 3412
```

```bash
vim notes.txt
# press Ctrl+Z: vim freezes and you get your prompt back
jobs
```

```text
[1]  - running    sleep 600
[2]  + suspended  vim notes.txt
```

The number in brackets is the **job number**; the `+` marks the current job, `-` the previous one.

## Moving between foreground and background

```bash
bg %2          # resume job 2 in the background
fg %1          # bring job 1 to the foreground
fg             # no argument = most recent job
kill %1        # signals work on job numbers too
```

A background job that tries to read from the terminal is stopped automatically until you `fg` it.

## Keeping jobs alive past logout

When the shell exits it sends `SIGHUP` to its jobs. Two defences:

```bash
nohup ./long-report.sh > report.log 2>&1 &   # immune to SIGHUP, logs to a file
disown %1                                    # remove an already-running job from the table
```

:::note
Modern terminals rarely need this — if you use `tmux` or `screen`, or your job runs under `systemd`, sessions survive reboots. But on a plain SSH box, `nohup ... &` is still the one-liner that saves a four-hour data job from a dropped connection.
:::

## Priorities: nice and renice

The kernel gives every process a **nice value** from -20 (most urgent) to +19 (most polite); the default is 0. Nice values only throttle you when the CPU is contended — on an idle machine they do nothing. Lower nice values require root:

```bash
nice -n 10 ./crunch-data.sh &     # start at nice 10, be a good citizen
renice -n 5 -p 3412               # soften a running process
sudo renice -n -5 -p 900          # speed up apache2 (needs root)
```

You can see the value in `top`'s `NI` column, or in `ps -o ni,pid,cmd -p 3412`.

:::exercise Juggle three jobs
Start `sleep 300` in the background, suspend a second one with `Ctrl+Z`, resume the suspended job in the background, then list the table and kill both.

```bash exercise
sleep 300 &
```

```bash solution
sleep 300 &
sleep 400        # press Ctrl+Z when it starts
jobs
bg %2
jobs
kill %1 %2
```
:::

:::quiz
? What does pressing Ctrl+Z in a shell do?
- Terminates the foreground job
+ Suspends (pauses) the foreground job and returns you to the prompt
- Sends the job to the background, still running
- Logs you out
> Ctrl+Z sends SIGTSTP: the job is paused, listed as `suspended` by jobs, and can be resumed with bg or fg.

? What is the difference between bg and nohup?
- bg survives logout, nohup does not
+ bg resumes a suspended job in the background; nohup also makes a job immune to SIGHUP when the shell exits
- They are aliases for the same thing
- nohup raises the process priority
> Background jobs still die with the shell's SIGHUP. nohup blocks that signal; disown removes the job from the table instead.

? Which nice value makes a process the *most* well-behaved on a busy system?
- -20
+ 19
- 0
- 10
> Higher nice values yield more to other processes. 19 is the politest; -20 is the most urgent and needs root.
:::

:::checklist
- I can start a job with `&` and read the jobs table (`+`, `-`, states)
- I can suspend a job with Ctrl+Z and resume it with `fg`/`bg`
- I can keep a job running after logout with `nohup` or `disown`
- I can start a process at a chosen nice value and change it later with `renice`
- I can explain why lower nice values require root
:::

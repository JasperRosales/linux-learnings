# linux-learnings

A free, visual course for learning Linux, following the [roadmap.sh Linux roadmap](https://roadmap.sh/linux) top to bottom. It is a static web app written in plain HTML, CSS and JavaScript modules. There is no framework and no build step — and no sandboxed terminal to fake it: every lesson shows real commands and their real output, for you to copy into a machine of your own.

**Live site:** https://jasperrosales.github.io/linux-learnings/

## What is inside

- **47 lessons in 17 sections**, from "What is Linux?" through navigation, the shell, permissions, text processing, users, processes, systemd, packages, disks, boot, networking, shell scripting, troubleshooting, and containers (cgroups, ulimits, Docker).
- **Real commands with real output.** Every ```bash block shows the exact command; a ```text block right after shows what it prints on a Debian/Ubuntu machine. Copy buttons everywhere.
- **Practice in every lesson:** an exercise with a hidden solution, a short quiz that explains each answer, and a checklist of what you should now be able to do.
- **Progress tracking** in your browser's local storage: checklist items and quiz answers, with export and import as JSON.
- Search (`/` or Ctrl+K), light and dark themes, and a layout that works on phones.

## Run it locally

Any static file server works. The app uses ES modules and `fetch`, so opening `index.html` directly from disk will not work.

```bash
git clone https://github.com/JasperRosales/linux-learnings.git
cd linux-learnings
python3 -m http.server 8000
# open http://localhost:8000
```

## Project structure

```text
index.html               app shell
content/course.js        section/lesson outline (ids map to content/lessons/<id>.md)
content/lessons/*.md     the lessons (front matter + prose + code + practice)
css/                     base tokens, layout, lesson, code blocks, roadmap
js/app.js                boot, routing (#/learn/<id>), course loading
js/md.js                 the small markdown dialect lessons use
js/codes.js              static highlighted code blocks with copy buttons
js/views/                home, lesson, practice (quiz + checklist), progress
js/highlight.js          hand-written syntax highlighting (shell included)
```

## Lesson format

Lessons are markdown with a tiny dialect:

| Syntax | Meaning |
|---|---|
| `---` front matter | `title`, `summary`, `nodes` (roadmap.sh node labels covered) |
| ` ```bash ` | commands, one per line, no prompt |
| ` ```text ` | the output those commands produce |
| `:::note` / `help` / `warning` / `error` | callouts |
| `:::details Title` | a collapsible deep dive |
| `:::exercise Title` | a task, with ` ```bash exercise ` and ` ```bash solution ` blocks |
| `:::quiz` | `? question`, `- wrong`, `+ correct`, `> why` |
| `:::checklist` | `- item` abilities you tick off |

## License

MIT — see [LICENSE](LICENSE).

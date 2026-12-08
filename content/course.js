// Course outline. Sections follow roadmap.sh/linux in order. Each lesson id
// maps to content/lessons/<id>.md, whose front matter holds its title,
// summary and the roadmap nodes it covers.

export const sections = [
  {
    id: 'intro', title: 'Introduction', path: 'intro',
    blurb: 'What Linux is, where it runs, and a terminal you can start using right now.',
    lessons: ['what-is-linux', 'your-terminal'],
  },
  {
    id: 'navigation', title: 'Navigation and files', path: 'navigation',
    blurb: 'Find your way around the tree, and read, write, copy and delete files.',
    lessons: ['navigation-basics', 'directory-hierarchy', 'files-crud'],
  },
  {
    id: 'editing', title: 'Editing text', path: 'editing',
    blurb: 'Two editors that are always installed: nano for the quick fix, vim for the deep end.',
    lessons: ['nano', 'vim'],
  },
  {
    id: 'shell', title: 'The shell', path: 'shell',
    blurb: 'How bash interprets a line: expansions, PATH lookup, and acting as root.',
    lessons: ['shell-basics', 'command-path', 'super-user'],
  },
  {
    id: 'streams', title: 'Streams and pipes', path: 'streams',
    blurb: 'Standard streams, redirection, and the pipe that glues small tools together.',
    lessons: ['redirects', 'pipes'],
  },
  {
    id: 'files', title: 'Files in depth', path: 'files',
    blurb: 'Permissions, links and inodes, archives, and finding anything by any property.',
    lessons: ['file-permissions', 'links-inodes', 'archiving', 'finding-files'],
  },
  {
    id: 'text', title: 'Text processing', path: 'text',
    blurb: 'The classic toolbox for slicing, sorting, searching and reshaping text.',
    lessons: ['viewing-files', 'sort-uniq', 'cut-tr', 'grep', 'awk'],
  },
  {
    id: 'users', title: 'Users and permissions', path: 'users',
    blurb: 'Accounts, groups, sudo, and changing who owns what.',
    lessons: ['user-management', 'managing-permissions'],
  },
  {
    id: 'processes', title: 'Processes', path: 'processes',
    blurb: 'What a process is, how to watch one, signal it, and run it in the background.',
    lessons: ['process-basics', 'signals', 'job-control'],
  },
  {
    id: 'services', title: 'Services and systemd', path: 'services',
    blurb: 'Units, systemctl, journalctl, and writing a service of your own.',
    lessons: ['systemd-basics', 'journalctl', 'creating-services'],
  },
  {
    id: 'packages', title: 'Packages', path: 'packages',
    blurb: 'Install and update software with apt, understand repositories, and meet snap and flatpak.',
    lessons: ['apt', 'repos-snap'],
  },
  {
    id: 'disks', title: 'Disks and filesystems', path: 'disks',
    blurb: 'Partitions, filesystems, mounts, and what LVM buys you.',
    lessons: ['disks-filesystems', 'adding-disks-lvm'],
  },
  {
    id: 'boot', title: 'Boot and logs', path: 'boot',
    blurb: 'From power button to login prompt, and where every event gets written down.',
    lessons: ['boot-process', 'logs'],
  },
  {
    id: 'networking', title: 'Networking', path: 'networking',
    blurb: 'IPs and interfaces, DNS, SSH to other machines, and firewalls that keep them out.',
    lessons: ['network-basics', 'dns', 'ssh', 'firewall'],
  },
  {
    id: 'scripting', title: 'Shell scripting', path: 'scripting',
    blurb: 'Turn what you have learned into scripts: variables, tests, loops, and debugging.',
    lessons: ['script-basics', 'conditionals', 'loops', 'script-debugging'],
  },
  {
    id: 'troubleshooting', title: 'Troubleshooting', path: 'troubleshooting',
    blurb: 'A method for a sick server: work through disk, memory, CPU, network and logs.',
    lessons: ['server-review', 'network-troubleshooting'],
  },
  {
    id: 'containers', title: 'Containers and limits', path: 'containers',
    blurb: 'cgroups, ulimits, and Docker in the terminal.',
    lessons: ['cgroups-ulimits', 'docker'],
  },
];

export type Skill = {
  slug: string;
  name: string;
  summary: string;
  install: string;
  repoUrl: string;
};

export const skills: Skill[] = [
  {
    slug: "git-wrapped",
    name: "git-wrapped",
    summary:
      "Local-first GitHub Wrapped — interactive story slides and a shareable poster, built on your machine.",
    install: "npx skills add litterthanlit/Git-wrapped",
    repoUrl: "https://github.com/litterthanlit/Git-wrapped",
  },
  {
    slug: "vyo",
    name: "vyo",
    summary:
      "Draws a codebase as a single poster or looping cover anyone can read, no code required.",
    install: "npx -y @litterthanlit/vyo init",
    repoUrl: "https://github.com/litterthanlit/vyo",
  },
  {
    slug: "continuity",
    name: "continuity",
    summary:
      "Motion design videos as code for agents — a typed timeline, deterministic renders, and checks on every frame.",
    install: "npm i -D @litterthanlit/continuity && npx ct init",
    repoUrl: "https://github.com/litterthanlit/continuity",
  },
];

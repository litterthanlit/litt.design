import type { Project } from "@/data/types";

export const projects: Project[] = [
  {
    slug: "carson",
    title: "Carson",
    category: "Creative Tool",
    status: "In progress",
    description:
      "A browser-based poster editor for messy, manual, David Carson-inspired compositions. Slice, scatter, xerox and re-roll a clean layout until it breaks in the right places, then undo your way back. A coding agent can work on the same poster beside you.",
    oneLineOutcome:
      "A poster editor that teaches Carson's layouts by letting you wreck one.",
    client: "Personal Project",
    year: "2026",
    services: ["Product Design", "Front-End Development", "Typography"],
    stack: ["React 19", "Fabric.js", "TypeScript", "Vite", "MCP"],
    accent: "#E0364F",
    coverMedia: {
      background: "linear-gradient(135deg, #1f1f1f 0%, #3a3a3a 100%)",
    },
    externalUrl: "https://carson-navy.vercel.app/",
    screens: [
      { label: "Editor", description: "Poster editor with its effects, layers and type controls", src: "/previews/carson/editor.jpg" },
    ],
    heroFrames: [
      { id: "carson-1", background: "linear-gradient(180deg, #1f1f1f, #E0364F)", focus: 0.3 },
      { id: "carson-2", background: "linear-gradient(180deg, #E0364F, #1f1f1f)", focus: 0.5 },
      { id: "carson-3", background: "linear-gradient(180deg, #1f1f1f, #E0364F)", focus: 0.7 },
    ],
    storyBlocks: [
      {
        label: "Challenge",
        heading: "You can't learn Carson from a grid",
        body: "David Carson's layouts look accidental, but every break is a decision. Studying the physical copies made it obvious: the only way to understand how the type moves is to move it yourself.",
      },
      {
        label: "Approach",
        heading: "Start boring, then wreck it",
        body: "Every poster begins finished and dull. Scramble the structure, scatter the headline, run it through the copier, re-roll the accident — and undo it. Precision and play become the same gesture.",
      },
      {
        label: "Execution",
        heading: "A real editor under the chaos",
        body: "Text, image, shape and fragment layers on a canvas. A copy machine that degrades each generation, a press with its own ink and misprints, torn found paper, and letters cut into strokes that stay editable. PNG export and full undo.",
      },
      {
        label: "Result",
        heading: "Controlled accidents",
        body: "A tribute that works as a teaching tool: seeded randomness you can walk back, so every broken layout is one you chose. An agent connects over MCP, and every move it makes can be undone too.",
      },
    ],
  },
  {
    slug: "brand",
    title: "Brand Playground",
    category: "Generative Tools",
    status: "In progress",
    description:
      "Paste a GitHub repo and get a moving brand kit drawn from its code: a logo, a palette, a typeface, motifs and six posts. Or open one of 23 small generators for patterns, gradients, dithers and kinetic type.",
    oneLineOutcome:
      "Paste a GitHub repo, get a moving brand kit drawn from its code.",
    client: "Personal Project",
    year: "2026",
    services: ["Product Design", "Generative Design", "Front-End Development"],
    stack: ["React 19", "TypeScript", "Vite", "Tailwind CSS", "MCP"],
    accent: "#FF4F1F",
    coverMedia: {
      background: "linear-gradient(135deg, #0a0a0a 0%, #1c2a30 100%)",
    },
    externalUrl: "https://brand-five-gules.vercel.app/",
    screens: [
      { label: "Brand kit", description: "The kit it draws from its own repo", src: "/previews/brand/kit.jpg" },
      { label: "Homepage", description: "Landing page with the repo field and the generators", src: "/previews/brand/home.jpg" },
    ],
    heroFrames: [
      { id: "brand-1", background: "linear-gradient(180deg, #F3F2EE, #FF4F1F)", focus: 0.3 },
      { id: "brand-2", background: "linear-gradient(180deg, #FF4F1F, #F3F2EE)", focus: 0.5 },
      { id: "brand-3", background: "linear-gradient(180deg, #F3F2EE, #FF4F1F)", focus: 0.7 },
    ],
    storyBlocks: [
      {
        label: "Challenge",
        heading: "Brand assets shouldn't need a pipeline",
        body: "Studios like Basement build their own small tools to make identity work feel alive. Most teams get a static style guide instead. This started as a study of those tools.",
      },
      {
        label: "Approach",
        heading: "Read the repo, then draw",
        body: "The wording of a repo picks the subject, and the subject picks the palette, typeface and motifs. A colour from the repo's own CSS wins. No AI model is involved, so the same repo always gives the same kit.",
      },
      {
        label: "Execution",
        heading: "Exports that match the preview",
        body: "Kits export as PNG, SVG and MP4, and the generators as SVG, PNG and WebM loops. Fonts are embedded so nothing shifts. Every loop closes without a jump.",
      },
      {
        label: "Result",
        heading: "23 tools, zero sign-up",
        body: "Every piece lives in its link, so it can be shared the moment it's made. Claude, ChatGPT and other agents can make and edit kits over MCP.",
      },
    ],
  },
  {
    slug: "hypher",
    title: "Hypher",
    category: "Product",
    status: "In progress",
    description:
      "Hypher carries decisions and next steps between Claude Code and Codex. Paste the project as it actually is, rants, screenshots and “don't do X” included, and it keeps one note that the next agent reads, works from and writes back to.",
    oneLineOutcome:
      "Switch coding agents without starting over.",
    client: "Personal Project",
    year: "2026",
    services: ["Product Strategy", "Product Design", "Full-Stack Development"],
    stack: ["Next.js", "Convex", "TypeScript", "MCP"],
    accent: "#3B82F6",
    coverMedia: {
      background: "linear-gradient(135deg, #f7f8fa 0%, #e8ecf3 100%)",
    },
    externalUrl: "https://www.hypher.app/",
    screens: [
      { label: "Homepage", description: "Landing page with a sample handoff between two agents", src: "/previews/hypher/home.jpg" },
      { label: "How it works", description: "The three steps: capture, the note and writeback", src: "/previews/hypher/how-it-works.jpg" },
    ],
    heroFrames: [
      { id: "hypher-1", background: "linear-gradient(180deg, #f7f8fa, #3B82F6)", focus: 0.3 },
      { id: "hypher-2", background: "linear-gradient(180deg, #3B82F6, #f7f8fa)", focus: 0.5 },
      { id: "hypher-3", background: "linear-gradient(180deg, #f7f8fa, #3B82F6)", focus: 0.7 },
    ],
    storyBlocks: [
      {
        label: "Challenge",
        heading: "Every new agent starts cold",
        body: "The code lives in the repo, but the decisions don't: why something changed, what not to do, what's half-finished. Switch agents or hit a usage limit and all of it has to be retyped.",
      },
      {
        label: "Approach",
        heading: "Capture, the note, writeback",
        body: "One field for messy input. Hypher keeps one bounded note per project: decisions with their reasons and who approved them, the goal, what's done and what's next. An agent writes back when it stops.",
      },
      {
        label: "Execution",
        heading: "Handoff that checks itself",
        body: "Work is checkpointed as it happens and checked against the working tree on resume. It sends the note, commit IDs and file names, and leaves file contents and diffs on your machine.",
      },
      {
        label: "Result",
        heading: "The next session starts warm",
        body: "In recorded runs between Claude Code and Codex CLI, the next agent opened by restating the latest decision and checking the code. Hypher is in a private pilot.",
      },
    ],
  },
  {
    slug: "studio-os",
    title: "Studio OS",
    category: "Design Tool",
    description:
      "A design tool that turns references into taste, and taste into UI. Work on a canvas, or point at something in the app you're already building, try ideas from your coding agent and shape one by hand.",
    oneLineOutcome:
      "A design tool built around taste. References in, shipped UI out.",
    client: "Personal Project",
    year: "2025–2026",
    services: ["Product Strategy", "UI Design", "AI Integration"],
    stack: ["Next.js", "Convex", "TypeScript", "Tailwind CSS", "MCP"],
    accent: "#2D3436",
    coverMedia: {
      background:
        "linear-gradient(135deg, #2D3436 0%, #636e72 50%, #b2bec3 100%)",
    },
    externalUrl: "https://studio-os.io/",
    screens: [
      { label: "Homepage", description: "Product landing with taste engine and canvas preview", src: "/previews/studio-os/home.png" },
      { label: "Preview", description: "Studio OS editor and inspector", src: "/previews/studio-os.png" },
    ],
    heroFrames: [
      { id: "sos-1", background: "linear-gradient(180deg, #2D3436, #636e72)", focus: 0.3 },
      { id: "sos-2", background: "linear-gradient(180deg, #636e72, #b2bec3)", focus: 0.5 },
      { id: "sos-3", background: "linear-gradient(180deg, #2D3436, #dfe6e9)", focus: 0.7 },
      { id: "sos-4", background: "linear-gradient(180deg, #b2bec3, #2D3436)", focus: 0.4 },
      { id: "sos-5", background: "linear-gradient(180deg, #636e72, #2D3436)", focus: 0.6 },
    ],
    storyBlocks: [
      {
        label: "Challenge",
        heading: "AI output has no taste",
        body: "Generative UI tools produce competent, forgettable layouts. The references that shape a designer's eye — moodboards, screenshots, type specimens — never make it into the prompt.",
      },
      {
        label: "Approach",
        heading: "References in, directives out",
        body: "Drop in a moodboard and Studio OS compiles it into taste directives: type, spacing, colour, and composition rules that every generated screen has to follow.",
      },
      {
        label: "Execution",
        heading: "Design in the app you're building",
        body: "Generated UI lands on a canvas as real, editable layout. In a running app you point at what you want to change, compare your agent's ideas, adjust one and keep it in the code. Editing in the cloud is in preview.",
      },
      {
        label: "Result",
        heading: "Taste you can reuse",
        body: "Direction stops living only in your head. The same directives shape every screen, so the output looks like it came from one designer with one point of view.",
      },
    ],
  },
  {
    slug: "vyo",
    title: "Vyo",
    category: "Agent Skill",
    status: "In progress",
    description:
      "A skill for Cursor, Claude Code and Codex. Your agent reads the repo, follows one action through the code and draws it as a poster anyone can read. The newest posters move: cutouts fly apart and reform, and thin lines draw the object face by face.",
    oneLineOutcome:
      "Turns a codebase into posters that explain the app to anyone.",
    client: "Personal Project",
    year: "2026",
    services: ["Product Design", "Agent Design", "Information Design"],
    stack: ["Agent Skills", "Node.js", "Canvas", "SVG", "Playwright"],
    accent: "#FF6A13",
    coverMedia: {
      background: "linear-gradient(135deg, #ff6a13 0%, #0a0a0a 100%)",
    },
    externalUrl: "https://vyo-nine.vercel.app/",
    screens: [
      { label: "One drawing, five prints", description: "Express routing in Optics, Obsidian, Alabaster, Riso and Contour", src: "/previews/vyo/five-prints.jpg" },
      { label: "Site", description: "Animated Collage beside still prints", src: "/previews/vyo/site.jpg" },
    ],
    heroFrames: [
      { id: "vyo-1", background: "linear-gradient(180deg, #0A0A0A, #FF6A13)", focus: 0.3 },
      { id: "vyo-2", background: "linear-gradient(180deg, #FF6A13, #0A0A0A)", focus: 0.5 },
      { id: "vyo-3", background: "linear-gradient(180deg, #0A0A0A, #FF6A13)", focus: 0.7 },
    ],
    storyBlocks: [
      {
        label: "Challenge",
        heading: "Code explains itself only to coders",
        body: "Clients, PMs and founders live with an app they can't read. Handoff docs go stale, and walkthroughs disappear after the call.",
      },
      {
        label: "Approach",
        heading: "A poster, not a document",
        body: "The agent picks one thing the code does and draws an object that explains it. Hypher is a folded note flying to the next agent. Git is two links meeting at a red joint. Redis is a key that wears away.",
      },
      {
        label: "Execution",
        heading: "Rules a machine can check",
        body: "One drawing prints in several styles without being redrawn. Every sheet is measured in Chromium, and it fails if the art runs into the type, the copy is cut or code jargon slips in. It exports as PNG, PDF and standalone HTML, and as GIF and MP4 when it moves.",
      },
      {
        label: "Result",
        heading: "A shared picture of the app",
        body: "One sheet a non-engineer can read in a minute and talk about with confidence.",
      },
    ],
  },
  {
    slug: "matter-ui",
    title: "Matter UI",
    category: "Design System",
    description:
      "A design language and component library for React and Tailwind CSS, drawn in seven worlds. Install one part or a whole screen with a single command, and give your coding agent the rules, the tokens and a linter to keep it on style.",
    oneLineOutcome:
      "One set of components in seven worlds, for people and their agents.",
    client: "Personal Project",
    year: "2026",
    services: ["Design Systems", "Agent Design", "Front-End Development"],
    stack: ["React", "Tailwind CSS", "shadcn", "Claude Code"],
    accent: "#0957FD",
    coverMedia: {
      background: "linear-gradient(135deg, #f7f5f3 0%, #0957fd 100%)",
    },
    externalUrl: "https://matterui.dev/",
    screens: [
      { label: "Homepage", description: "Landing page with the parts and the world switcher", src: "/previews/matter-ui/home.jpg" },
      { label: "Screens", description: "A whole page to start from, a chat with an agent beside its work", src: "/previews/matter-ui/screens.jpg" },
    ],
    heroFrames: [
      { id: "matter-ui-1", background: "linear-gradient(180deg, #F7F5F3, #0957FD)", focus: 0.3 },
      { id: "matter-ui-2", background: "linear-gradient(180deg, #0957FD, #F7F5F3)", focus: 0.5 },
      { id: "matter-ui-3", background: "linear-gradient(180deg, #F7F5F3, #0957FD)", focus: 0.7 },
    ],
    storyBlocks: [
      {
        label: "Challenge",
        heading: "Agents build in everyone's voice but yours",
        body: "Ask an agent for a page and you get the average of the internet: purple gradients, three icon cards, a bounce on everything.",
      },
      {
        label: "Approach",
        heading: "Every part has a world view",
        body: "Press, Depth, Device, Plain, Rack, Heat and Matte. Each world has its own idea of what a button, a slider or a switch is made of. An app picks one and stays in it.",
      },
      {
        label: "Execution",
        heading: "Install the part, or the taste",
        body: "Components, blocks and whole screens come from a shadcn registry. The design language comes as a skill an agent reads before it builds, with a linter for what it gets wrong.",
      },
      {
        label: "Result",
        heading: "From litt.md to Matter UI",
        body: "It began as litt.md, one style written down for an agent. It's now a public library with its own site, and the same rules hold all seven worlds together.",
      },
    ],
  },
  {
    slug: "good-md",
    title: "Houston-MD",
    category: "Desktop App",
    description:
      "A native Markdown reader built with Tauri. Opens and renders .md and .mdx files with syntax highlighting, GFM support, and a clean tabbed reading interface. Lightweight, fast, local-first.",
    oneLineOutcome:
      "A native desktop Markdown reader that prioritizes reading comfort over editing features.",
    client: "Personal Project",
    year: "2026",
    services: ["Product Design", "Desktop Development", "Typography"],
    stack: ["Tauri 2", "React 19", "Vite", "TypeScript"],
    accent: "#00B894",
    coverMedia: {
      background:
        "linear-gradient(135deg, #00B894 0%, #55efc4 50%, #dfe6e9 100%)",
    },
    externalUrl: "https://houston-md.vercel.app/",
    heroFrames: [
      { id: "gmd-1", background: "linear-gradient(180deg, #00B894, #55efc4)", focus: 0.3 },
      { id: "gmd-2", background: "linear-gradient(180deg, #55efc4, #dfe6e9)", focus: 0.5 },
      { id: "gmd-3", background: "linear-gradient(180deg, #00B894, #81ecec)", focus: 0.7 },
      { id: "gmd-4", background: "linear-gradient(180deg, #dfe6e9, #00B894)", focus: 0.4 },
      { id: "gmd-5", background: "linear-gradient(180deg, #55efc4, #00cec9)", focus: 0.6 },
    ],
    storyBlocks: [
      {
        label: "Challenge",
        heading: "Markdown readers try to do too much",
        body: "Most Markdown apps are editors first. Readers who just want to open and read files get buried under editing chrome and configuration.",
      },
      {
        label: "Approach",
        heading: "Read-first, native-fast",
        body: "Built on Tauri for native performance with a minimal React UI. Drag-and-drop files, tabbed reading, keyboard navigation — nothing more.",
      },
      {
        label: "Execution",
        heading: "GFM, syntax highlighting, clean type",
        body: "Full GitHub-flavored Markdown support with syntax highlighting, auto-linked headings, and a reading layout designed around comfortable line lengths.",
      },
      {
        label: "Result",
        heading: "Opens instantly, reads beautifully",
        body: "A lightweight native app that does one thing well — rendering Markdown with the care of a good book layout.",
      },
    ],
    metrics: [
      { label: "Bundle Size", value: "~4MB" },
      { label: "Startup Time", value: "<200ms" },
      { label: "Formats", value: "md/mdx" },
    ],
  },
  {
    slug: "vceezy",
    title: "VCEEZY",
    category: "Web3 Platform",
    description:
      "A music and NFT platform on Hedera. Player, collection, archive, merch, and token-gated content with wallet connectivity. Monochrome quiet-luxury design with spring-driven motion.",
    oneLineOutcome:
      "A music platform where artists own their distribution through NFTs on Hedera.",
    client: "VCeezy",
    year: "2026",
    services: ["Brand Identity", "Web Design", "Web3 Integration"],
    stack: ["Next.js", "Hedera SDK", "Framer Motion", "Howler.js"],
    accent: "#1A1A1A",
    coverMedia: {
      background:
        "linear-gradient(135deg, #1A1A1A 0%, #4a4a4a 50%, #8a8a8a 100%)",
    },
    externalUrl: "https://vceezy.vercel.app/",
    heroFrames: [
      { id: "vc-1", background: "linear-gradient(180deg, #1A1A1A, #4a4a4a)", focus: 0.3 },
      { id: "vc-2", background: "linear-gradient(180deg, #4a4a4a, #8a8a8a)", focus: 0.5 },
      { id: "vc-3", background: "linear-gradient(180deg, #1A1A1A, #6a6a6a)", focus: 0.7 },
      { id: "vc-4", background: "linear-gradient(180deg, #8a8a8a, #1A1A1A)", focus: 0.4 },
      { id: "vc-5", background: "linear-gradient(180deg, #4a4a4a, #2a2a2a)", focus: 0.6 },
    ],
    storyBlocks: [
      {
        label: "Challenge",
        heading: "Artists lose control on streaming platforms",
        body: "Streaming services commoditize music. Artists need a way to distribute directly to fans with ownership, exclusivity, and real revenue.",
      },
      {
        label: "Approach",
        heading: "Token-gated music on Hedera",
        body: "NFT-based ownership on Hedera's low-cost network. Wallet-connected player, collection management, and a merch storefront — all in one monochrome interface.",
      },
      {
        label: "Execution",
        heading: "Quiet luxury, spring-driven motion",
        body: "Geist Sans typography, pill-shaped buttons, fadeUp animations with blur. Every interaction uses spring physics — no CSS easing. The design gets out of the music's way.",
      },
      {
        label: "Result",
        heading: "Direct artist-to-fan distribution",
        body: "A platform where artists control their catalog, fans own what they buy, and the interface respects both the music and the listener.",
      },
    ],
    metrics: [
      { label: "Routes", value: "7" },
      { label: "Chain", value: "Hedera" },
      { label: "Design", value: "Monochrome" },
    ],
  },
  {
    slug: "wavr",
    title: "Wavr",
    category: "Creative Tool",
    description:
      "A browser editor for light that moves. Open one of fifteen pieces, shape its color and motion, set how it answers your hand, then keep it as a picture, a video or an embed.",
    oneLineOutcome:
      "Light that moves, made in your browser.",
    client: "Personal Project",
    year: "2026",
    services: ["Product Design", "WebGL Development", "Shader Programming"],
    stack: ["Next.js", "WebGL 2", "GLSL", "Zustand", "Tailwind"],
    accent: "#E17055",
    coverMedia: {
      background:
        "linear-gradient(135deg, #E17055 0%, #fab1a0 40%, #ffeaa7 100%)",
    },
    externalUrl: "https://wavr-v1.vercel.app/",
    screens: [
      { label: "Landing", description: "One piece running over the whole page", src: "/previews/wavr/landing.jpg" },
      { label: "Editor", description: "The collection under the picture, open on the clouds of Resonance", src: "/previews/wavr/editor.jpg" },
    ],
    heroFrames: [
      { id: "wavr-1", background: "linear-gradient(180deg, #E17055, #fab1a0)", focus: 0.3 },
      { id: "wavr-2", background: "linear-gradient(180deg, #fab1a0, #ffeaa7)", focus: 0.5 },
      { id: "wavr-3", background: "linear-gradient(180deg, #E17055, #fdcb6e)", focus: 0.7 },
      { id: "wavr-4", background: "linear-gradient(180deg, #ffeaa7, #E17055)", focus: 0.4 },
      { id: "wavr-5", background: "linear-gradient(180deg, #fab1a0, #fdcb6e)", focus: 0.6 },
    ],
    storyBlocks: [
      {
        label: "Challenge",
        heading: "Gradient tools are static",
        body: "CSS gradient generators produce flat output. Designers want animated, organic gradients but shader programming has a steep learning curve.",
      },
      {
        label: "Approach",
        heading: "Pieces, not parameters",
        body: "The editor opens on a finished piece of light: a cloud bank, a halo, folds over still water. Each one brings only the dials that change it, so there is nothing to learn before it looks good.",
      },
      {
        label: "Execution",
        heading: "Light with weight",
        body: "Every piece is its own shader and answers the pointer in its own way: clouds part, an opening shifts, a flare follows. Soft pieces are drawn with fewer pixels and frames are paced to the screen, so a slow graphics card can keep up.",
      },
      {
        label: "Result",
        heading: "Ready to use as it is",
        body: "A piece leaves as a picture at twice the size on screen, a five-second video, a link that opens it as it is now, or an embed for another page. Play mode turns the collection into a room you can look around.",
      },
    ],
    metrics: [
      { label: "Pieces", value: "15" },
      { label: "Looks", value: "31" },
      { label: "Ways to keep one", value: "4" },
    ],
  },
  {
    slug: "data-art",
    title: "Data Art",
    category: "Data Visualization",
    description:
      "Sculptures made from real public data, each one running live in the browser. Every piece takes a single dataset, from earthquakes to eleven years of coastal weather, and gives it a body you can orbit.",
    oneLineOutcome: "Interactive sculptures made from real data.",
    client: "Personal Project",
    year: "2026",
    services: ["Art Direction", "Data Visualization", "WebGL Development"],
    stack: ["Three.js", "WebGL 2", "GLSL", "Web Audio", "Vite"],
    accent: "#4FB0A2",
    coverMedia: {
      background: "linear-gradient(135deg, #030308 0%, #2a63f5 50%, #ffb347 100%)",
    },
    externalUrl: "https://data-art.dev/",
    screens: [
      { label: "Fault Memory", description: "42,000 earthquakes hung in the dark, without a globe", src: "/previews/data-art/fault-memory.jpg" },
      { label: "Resonant Archive", description: "7,500 public-domain scores woven into threads you can hear", src: "/previews/data-art/resonant-archive.jpg" },
      { label: "Latent Archive", description: "20,000 museum artworks broken into 320,000 points of pigment", src: "/previews/data-art/latent-archive.jpg" },
      { label: "Varna Weather Galaxy", description: "Eleven years over the Black Sea, wound hour by hour into one thread", src: "/previews/data-art/varna-weather-galaxy.jpg" },
    ],
    heroFrames: [
      { id: "data-art-1", background: "linear-gradient(180deg, #030308, #2a63f5)", focus: 0.3 },
      { id: "data-art-2", background: "linear-gradient(180deg, #2a63f5, #4fb0a2)", focus: 0.5 },
      { id: "data-art-3", background: "linear-gradient(180deg, #ffb347, #030308)", focus: 0.7 },
    ],
    storyBlocks: [
      {
        label: "Challenge",
        heading: "Charts answer, they rarely move you",
        body: "Public archives hold centuries of music, painting and weather. A chart can sum them up, but it can't show how large they are or what it feels like to stand inside one.",
      },
      {
        label: "Approach",
        heading: "One dataset, one body",
        body: "The data decides the shape. In Varna Weather Galaxy a turn is a year and a coil is a day, so winter always falls on one side and warm days swing wide.",
      },
      {
        label: "Execution",
        heading: "Every record, drawn on the graphics card",
        body: "Each hour, earthquake and patch of paint is its own grain of light, moved by the shader instead of the page. The pieces share one camera, one way of choosing a view and one quiet mode, so learning one teaches the rest.",
      },
      {
        label: "Result",
        heading: "Four pieces on one site",
        body: "Hover to recall a single day, score, painting or earthquake. Click to hold it, drag to orbit. Two of the pieces can also be redrawn in ink on white paper.",
      },
    ],
  },
];

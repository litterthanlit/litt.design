import type { StaticImageData } from "next/image";
import { projects } from "@/data/projects";
// Made by scripts/covers/build.mjs. Imported, not linked by path, so a new picture
// gets a new URL and no cache can go on showing the old one.
import dataArt from "@/public/previews/covers/data-art-landscape.jpg";
import hypher from "@/public/previews/covers/hypher-landscape.jpg";
import littWorks from "@/public/previews/covers/litt-works-landscape.jpg";
import matterUi from "@/public/previews/covers/matter-ui-landscape.jpg";
import studioOs from "@/public/previews/covers/studio-os-landscape.jpg";
import vyo from "@/public/previews/covers/vyo-landscape.jpg";
import wavr from "@/public/previews/covers/wavr-landscape.jpg";

// The homepage project list, in order. Reorder, add or remove
// lines here to change what shows up and in which order.
export type WorkItem =
  // A project from data/projects.ts (links to its /work/<slug> page)
  | { type: "project"; slug: string; cover: StaticImageData }
  // The litt.works digital art card (/art is served by the gallery app)
  | { type: "art"; href: string; cover: StaticImageData };

export const workList: WorkItem[] = [
  { type: "project", slug: "hypher", cover: hypher },
  { type: "project", slug: "wavr", cover: wavr },
  { type: "project", slug: "vyo", cover: vyo },
  { type: "project", slug: "studio-os", cover: studioOs },
  { type: "project", slug: "matter-ui", cover: matterUi },
  { type: "project", slug: "data-art", cover: dataArt },
  { type: "art", href: "/art", cover: littWorks },
];

// Everything a project on the homepage needs
export type WorkCard = {
  key: string;
  title: string;
  category: string;
  year: string;
  // One line on what it is
  summary: string;
  href: string;
  // /art is a separate app on this domain, so it takes a plain <a>, not <Link>
  sameApp: boolean;
  cover: StaticImageData;
};

// A project's cover, when it's on the homepage
export const coverFor = (slug: string) => workList.find((item) => item.type === "project" && item.slug === slug)?.cover;

// The projects on the homepage, in its order
export const workSlugs = workList.flatMap((item) => (item.type === "project" ? [item.slug] : []));

export function workCards(items: WorkItem[] = workList): WorkCard[] {
  return items.flatMap((item): WorkCard[] => {
    if (item.type === "art") {
      return [
        {
          key: "litt-works",
          title: "litt.works",
          category: "Digital Art",
          year: "2024–26",
          summary: "Abstract digital art: prints, visual experiments and long-form pieces.",
          href: item.href,
          sameApp: false,
          cover: item.cover,
        },
      ];
    }
    const project = projects.find((p) => p.slug === item.slug);
    if (!project) return [];
    return [
      {
        key: project.slug,
        title: project.title,
        category: project.category,
        year: project.year.slice(-4),
        summary: project.oneLineOutcome,
        href: `/work/${project.slug}`,
        sameApp: true,
        cover: item.cover,
      },
    ];
  });
}

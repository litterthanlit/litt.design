import Image, { type ImageProps } from "next/image";
import Link from "next/link";
import { HomeRow } from "@/components/home-row";
import { LiveCover } from "@/components/live-cover";
import { Reveal } from "@/components/reveal";
import type { WorkCard } from "@/data/work";

// A pair, then one wide project, and so on. A project left without a partner goes wide.
const isWide = (index: number, count: number) => index % 3 === 2 || (index % 3 === 0 && index === count - 1);

// The widths the layout gives a picture: the content column, or half of it
const WIDE_SIZES = "(min-width: 1200px) 984px, (min-width: 768px) calc(100vw - 184px), calc(100vw - 40px)";
const HALF_SIZES = "(min-width: 1200px) 480px, (min-width: 640px) 50vw, calc(100vw - 40px)";

export function WorkSection({ cards }: { cards: WorkCard[] }) {
  return (
    <HomeRow id="work" label="Work" wide>
      <ul role="list" className="grid gap-x-6 gap-y-12 sm:grid-cols-2 md:gap-y-24">
        {cards.map((card, i) => {
          const wide = isWide(i, cards.length);
          return (
            <li key={card.key} className={wide ? "sm:col-span-2" : undefined}>
              {/* The first pair is on the first screen, so it reveals in CSS and paints before JS loads */}
              {i < 2 ? (
                <div className={`reveal-in ${i === 0 ? "[animation-delay:240ms]" : "[animation-delay:300ms]"}`}>
                  <WorkLink card={card} wide={wide} loading="eager" fetchPriority={i === 0 ? "high" : "auto"} />
                </div>
              ) : (
                <Reveal blur={0}>
                  <WorkLink card={card} wide={wide} />
                </Reveal>
              )}
            </li>
          );
        })}
      </ul>
    </HomeRow>
  );
}

// The picture with its name and line under it, all one link: <Link> inside this
// app, a plain <a> to /art
function WorkLink({ card, wide, ...image }: { card: WorkCard; wide: boolean } & Pick<ImageProps, "loading" | "fetchPriority">) {
  const className = "group block focus-visible:outline-offset-4";
  const content = (
    <>
      {/* The hairline keeps dark covers from melting into the dark canvas. The picture
          sits at -z-1 so the line draws over it. */}
      <div className="relative isolate aspect-[16/10] overflow-hidden bg-card-hover dark:outline dark:-outline-offset-1 dark:outline-line">
        <Image
          src={card.cover}
          alt=""
          fill
          sizes={wide ? WIDE_SIZES : HALF_SIZES}
          className="-z-1 object-cover"
          {...image}
        />
        <LiveCover project={card.key} />
      </div>
      <div className={`mt-4 grid gap-x-6 gap-y-1 ${wide ? "sm:grid-cols-2" : ""}`}>
        <h3 className="text-body font-medium text-ink">
          {card.title}
          <span
            className="ml-1 inline-block text-muted transition-[translate,color] duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-ink motion-reduce:transition-none"
            aria-hidden="true"
          >
            →
          </span>
        </h3>
        <p className="text-body text-ink/60">{card.summary}</p>
      </div>
    </>
  );
  return card.sameApp ? (
    <Link href={card.href} transitionTypes={["nav-forward"]} className={className}>
      {content}
    </Link>
  ) : (
    <a href={card.href} className={className}>
      {content}
    </a>
  );
}

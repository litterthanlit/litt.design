"use client";

import { useRef, type DragEvent, type FocusEvent, type MouseEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { motion, useReducedMotion, type HTMLMotionProps, type Variants } from "framer-motion";

export const SPRING = { type: "spring", stiffness: 460, damping: 42, mass: 1 } as const;

const entrance: Variants = {
  hidden: { opacity: 0, y: 8 },
  shown: { opacity: 1, y: 0 },
};

type CarouselProps = { label: string } & Pick<HTMLMotionProps<"div">, "children" | "onKeyDown" | "onFocus" | "onBlur">;

// The region starts its slides' entrance when it scrolls into view
export function Carousel({ label, ...rest }: CarouselProps) {
  return (
    <motion.div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "-80px" }}
      {...rest}
    />
  );
}

type SlideProps = {
  index: number;
  count: number;
  className?: string;
  children: ReactNode;
  onFocus?: (event: FocusEvent<HTMLDivElement>) => void;
  ref?: Ref<HTMLDivElement>;
};

// The server renders the hidden first frame without knowing the motion setting,
// so CSS shows a slide at once under reduced motion, before it scrolls into view.
// The first slide is on the first screen, so it reveals in CSS like the rows
// above it and paints before JS loads.
export function Slide({ index, count, className = "", ...rest }: SlideProps) {
  const reduce = useReducedMotion();
  const first = index === 0;
  return (
    <motion.div
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${count}`}
      className={`${first ? "reveal-in [animation-delay:240ms]" : "motion-reduce:opacity-100! motion-reduce:transform-none!"} ${className}`}
      variants={first ? undefined : entrance}
      transition={reduce ? { duration: 0 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1], delay: index * 0.03 }}
      {...rest}
    />
  );
}

const ICONS = {
  previous: "M11 3 5 8l6 5",
  next: "M5 3 11 8l-6 5",
  pause: "M5.5 3.5v9M10.5 3.5v9",
  play: "M5.5 3.5v9l7-4.5z",
};

type RoundButtonProps = { icon: keyof typeof ICONS; label: string; disabled?: boolean; onClick: () => void };

// aria-disabled rather than disabled, so focus stays on the button at either end
export function RoundButton({ icon, label, disabled = false, onClick }: RoundButtonProps) {
  const nudge = icon === "previous" ? "active:-translate-x-0.5" : icon === "next" ? "active:translate-x-0.5" : "";
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
      className={`grid size-9 cursor-pointer place-items-center text-charcoal/50 transition-[color,translate] duration-100 ease-out hover:text-ink aria-disabled:cursor-default aria-disabled:text-charcoal/15 aria-disabled:hover:text-charcoal/15 aria-disabled:active:translate-x-0 pointer-coarse:size-11 motion-reduce:transition-none motion-reduce:active:translate-x-0 ${nudge}`}
    >
      <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="butt" strokeLinejoin="miter" aria-hidden="true">
        <path d={ICONS[icon]} />
      </svg>
    </button>
  );
}

export function slidesOf(element: HTMLElement | null): HTMLElement[] {
  return element ? Array.from(element.children as HTMLCollectionOf<HTMLElement>) : [];
}

// A mouse click focuses a link too, and that must not move a reel
export function isKeyboardFocus(event: FocusEvent<Element>) {
  return event.target.matches(":focus-visible");
}

// A press that travels further than this is a drag, not a click on the card under it
const CLICK_SLOP = 6;

// Spread on the element around a draggable track of links
export function useDragGuard() {
  const start = useRef<{ x: number; y: number } | null>(null);
  const travelled = useRef(false);

  return {
    onPointerDownCapture(event: PointerEvent) {
      start.current = { x: event.clientX, y: event.clientY };
      travelled.current = false;
    },
    onPointerMoveCapture(event: PointerEvent) {
      if (start.current && Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > CLICK_SLOP) {
        travelled.current = true;
      }
    },
    // detail is 0 for a click from the keyboard, which is never a drag
    onClickCapture(event: MouseEvent) {
      if (travelled.current && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    // Otherwise the browser starts dragging the link itself and cancels the pointer
    onDragStart(event: DragEvent) {
      event.preventDefault();
    },
  };
}

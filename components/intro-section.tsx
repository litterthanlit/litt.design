import Image from "next/image";

// Lines up with the content column of the rows below it
export function IntroSection() {
  return (
    <section className="section-shell pt-16 pb-10 md:pt-24 md:pb-14">
      <div className="max-w-[800px] md:pl-[120px]">
        <div className="reveal-in-scale size-16 overflow-hidden rounded-[4px] ring-1 ring-ink/8">
          <Image
            src="/nick.png"
            alt="Portrait of Nick"
            width={64}
            height={64}
            className="h-full w-full object-cover"
            priority
          />
        </div>

        <h1 className="reveal-in mt-6 text-[24px] leading-[1.16] tracking-[-0.03em] [animation-delay:60ms] md:text-[28px]">
          <span className="block font-medium text-ink">Nick Georgiev</span>
          <span className="block font-normal text-muted">Designer who builds</span>
        </h1>
      </div>
    </section>
  );
}

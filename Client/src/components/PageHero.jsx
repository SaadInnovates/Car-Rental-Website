/**
 * Full-bleed photo banner for the content pages (About, How it works, Become a host).
 * `image` is a still from the home film, e.g. "overlook" → /film/overlook.webp (phones get the -m crop).
 */
export default function PageHero({ image, eyebrow, title, children, actions }) {
  return (
    <section className="tw:relative tw:isolate tw:overflow-hidden tw:bg-inverse tw:text-on-inverse">
      <picture>
        <source media="(max-width: 767px)" srcSet={`/film/${image}-m.webp`} />
        <img src={`/film/${image}.webp`} alt="" className="tw:absolute tw:inset-0 tw:-z-10 tw:size-full tw:object-cover" />
      </picture>
      <div className="tw:absolute tw:inset-0 tw:-z-10 tw:bg-linear-to-t tw:from-inverse/90 tw:via-inverse/45 tw:to-inverse/10 tw:md:bg-linear-to-r tw:md:from-inverse/85 tw:md:via-inverse/40 tw:md:to-transparent" />
      <div className="tw:mx-auto tw:flex tw:min-h-[26rem] tw:max-w-6xl tw:flex-col tw:justify-end tw:px-5 tw:pt-24 tw:pb-12 tw:md:min-h-[32rem] tw:md:justify-center tw:md:px-8 tw:md:py-20">
        <div className="tw:max-w-xl">
          {eyebrow && <p className="tw:m-0 tw:text-xs tw:font-bold tw:tracking-[0.2em] tw:text-primary tw:uppercase">{eyebrow}</p>}
          <h1 className="tw:mt-3 tw:mb-0 tw:text-4xl tw:leading-[1.08] tw:font-extrabold tw:tracking-tight tw:text-on-inverse tw:md:text-6xl">{title}</h1>
          {children && <div className="tw:mt-4 tw:text-lg tw:text-on-inverse/85">{children}</div>}
          {actions && <div className="tw:mt-7 tw:flex tw:flex-wrap tw:gap-3">{actions}</div>}
        </div>
      </div>
    </section>
  );
}

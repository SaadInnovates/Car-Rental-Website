import { useEffect } from "react";
import { Link } from "react-router-dom";
import PageHero from "./PageHero";
import Button from "./ui/Button";

const VALUES = [
  {
    icon: "bi-tag",
    title: "Prices you can trust",
    text: "The daily price on a listing is the price. Nothing is charged until the host approves, and cancelling before the trip refunds a card payment.",
  },
  {
    icon: "bi-people",
    title: "Real people, real reviews",
    text: "Every car belongs to a host you can see before booking, and only renters who finished a trip can review it.",
  },
  {
    icon: "bi-tree",
    title: "Fewer idle cars",
    text: "A car that serves many journeys means fewer cars on the road, less congestion and lower emissions.",
  },
];

const TEAM = [
  { name: "Muhammad Saad Zubair", role: "Chief Executive Officer", img: "/images/team1.jpeg" },
  { name: "Affan Itrat", role: "Chief Operations Officer", img: "/images/team2.jpeg" },
  { name: "Shehroz Awan", role: "Chief Technology Officer", img: "/images/team3.jpeg" },
];

const About = () => {
  useEffect(() => {
    document.title = "About · AutoInnovates";
  }, []);

  return (
    <main>
      <PageHero image="streets" eyebrow="About AutoInnovates" title="Cars should be shared, not parked.">
        Most cars sit still most of the day. AutoInnovates lets their owners rent them to people nearby, simply and fairly.
      </PageHero>

      <section className="tw:mx-auto tw:grid tw:max-w-6xl tw:gap-10 tw:px-5 tw:py-16 tw:md:grid-cols-2 tw:md:items-center tw:md:gap-16 tw:md:px-8 tw:md:py-24">
        <img src="/film/host.webp" alt="A host's car parked in a driveway at sunset" className="tw:aspect-[4/3] tw:w-full tw:rounded-lg tw:object-cover" loading="lazy" />
        <div>
          <h2 className="tw:m-0 tw:text-3xl tw:font-extrabold tw:tracking-tight tw:md:text-4xl">Our vision</h2>
          <p className="tw:mt-4 tw:mb-0 tw:text-xl tw:leading-relaxed">
            A world where every car serves multiple journeys, reducing congestion and emissions.
          </p>
          <p className="tw:mt-4 tw:mb-0 tw:text-text-muted">
            We built AutoInnovates as a peer-to-peer marketplace: hosts list the cars they already own, renters book them by the day,
            and both sides deal with each other directly, without a rental counter in between.
          </p>
          <div className="tw:mt-6 tw:flex tw:flex-wrap tw:gap-3">
            <Button to="/how-it-works" variant="secondary">
              See how it works
            </Button>
          </div>
        </div>
      </section>

      <section className="tw:border-y tw:border-border tw:bg-surface">
        <div className="tw:mx-auto tw:max-w-6xl tw:px-5 tw:py-16 tw:md:px-8 tw:md:py-24">
          <h2 className="tw:m-0 tw:text-3xl tw:font-extrabold tw:tracking-tight tw:md:text-4xl">What we stand for</h2>
          <ul className="tw:m-0 tw:mt-10 tw:grid tw:list-none tw:gap-10 tw:p-0 tw:md:grid-cols-3">
            {VALUES.map((v) => (
              <li key={v.title}>
                <span className="tw:flex tw:size-12 tw:items-center tw:justify-center tw:rounded-pill tw:bg-primary-soft tw:text-xl" aria-hidden="true">
                  <i className={`bi ${v.icon}`} />
                </span>
                <h3 className="tw:mt-5 tw:mb-0 tw:text-lg tw:font-bold">{v.title}</h3>
                <p className="tw:mt-2 tw:mb-0 tw:text-text-muted">{v.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="tw:mx-auto tw:max-w-6xl tw:px-5 tw:py-16 tw:md:px-8 tw:md:py-24">
        <h2 className="tw:m-0 tw:text-3xl tw:font-extrabold tw:tracking-tight tw:md:text-4xl">The team</h2>
        <ul className="tw:m-0 tw:mt-10 tw:grid tw:list-none tw:gap-8 tw:p-0 tw:sm:grid-cols-3">
          {TEAM.map((m) => (
            <li key={m.name}>
              <img src={m.img} alt="" className="tw:aspect-[4/5] tw:w-full tw:rounded-lg tw:bg-surface-alt tw:object-cover" loading="lazy" />
              <p className="tw:mt-4 tw:mb-0 tw:text-lg tw:font-bold">{m.name}</p>
              <p className="tw:m-0 tw:text-text-muted">{m.role}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="tw:mx-auto tw:grid tw:max-w-6xl tw:gap-4 tw:px-5 tw:pb-20 tw:md:grid-cols-2 tw:md:px-8">
        {[
          { to: "/cars", img: "road", title: "Need a car?", text: "Browse cars from hosts near you.", cta: "Find a car" },
          { to: "/become-host", img: "overlook", title: "Have a car?", text: "Earn from the days it would sit parked.", cta: "Become a host" },
        ].map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="tw:group tw:relative tw:isolate tw:flex tw:min-h-64 tw:flex-col tw:justify-end tw:overflow-hidden tw:rounded-lg tw:p-7 tw:text-on-inverse tw:no-underline"
          >
            <img
              src={`/film/${c.img}.webp`}
              alt=""
              loading="lazy"
              className="tw:absolute tw:inset-0 tw:-z-10 tw:size-full tw:object-cover tw:transition-transform tw:duration-500 tw:ease-out tw:group-hover:scale-105"
            />
            <div className="tw:absolute tw:inset-0 tw:-z-10 tw:bg-linear-to-t tw:from-inverse/90 tw:via-inverse/40 tw:to-transparent" />
            <span className="tw:text-2xl tw:font-extrabold tw:tracking-tight">{c.title}</span>
            <span className="tw:mt-1 tw:text-on-inverse/85">{c.text}</span>
            <span className="tw:mt-4 tw:inline-flex tw:items-center tw:gap-2 tw:font-semibold tw:text-primary">
              {c.cta} <i className="bi bi-arrow-right tw:transition-transform tw:duration-150 tw:group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </section>
    </main>
  );
};

export default About;

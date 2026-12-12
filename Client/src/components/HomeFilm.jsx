import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { mountLetsScroll } from "../lib/letsScroll";
import "../styles/HomeFilm.css";

import { palette } from "../lib/palette";
// The home page hero: a scroll-scrubbed film (one continuous camera move, six clips).
// Desktop gets 16:9 clips, phones their own 9:16 versions; each poster is its clip's first
// frame, so nothing jumps when a video takes over from it. Files live in public/film/.
const film = (name) => ({
  still: `/film/${name}.webp`,
  stillMobile: `/film/${name}-m.webp`,
  clip: `/film/${name}.mp4`,
  clipMobile: `/film/${name}-m.mp4`,
});

const AMBER = palette.primary;
const TEAL = palette.accentBright;

const SECTIONS = [
  {
    id: "city", label: "The city", ...film("city"), accent: AMBER, scroll: 1.6, linger: 0.35, desktop: { scroll: 1.1, linger: 0.2 },
    eyebrow: "Peer-to-peer car rental",
    title: "Rent the car next door.",
    body: "Real cars from real people in your city, booked straight from their owners.",
    tags: ["Request to book", "Pay on pickup"],
  },
  {
    id: "streets", label: "Nearby", ...film("streets"), accent: TEAL,
    eyebrow: "Every kind, close by",
    title: "A car on every street.",
    body: "Search by city, dates and price, and see what is parked near you.",
  },
  {
    id: "host", label: "Hosts", ...film("host"), accent: AMBER,
    eyebrow: "For hosts",
    title: "Your car earns while you don't.",
    body: "List it in minutes, set your own price, and approve every request yourself.",
  },
  {
    id: "keys", label: "Trust", ...film("keys"), accent: TEAL,
    eyebrow: "Trust built in",
    title: "Hand over the keys with confidence.",
    body: "Verified emails, reviews from real trips, and support when you need it.",
  },
  {
    id: "road", label: "The road", ...film("road"), accent: AMBER,
    eyebrow: "Go further",
    title: "The weekend is calling.",
    body: "Pick your dates, send a request, and hit the road once your host approves.",
  },
  {
    id: "overlook", label: "Start", ...film("overlook"), accent: AMBER, scroll: 1.6, linger: 0.25, desktop: { scroll: 1.1, linger: 0.2 },
    eyebrow: "Your trip starts here",
    title: "Find your car.",
    body: "Browse cars near you, or start earning from the one in your driveway.",
    cta: {
      primary: { label: "Find a car", href: "/cars" },
      secondary: { label: "Become a host", href: "/become-host" },
    },
  },
];

// A mouse wheel moves ~100px a notch, far less than a finger flick, so on desktop each scene gets
// less scroll, the video catches up with the scroll faster, and the next clips load in the background
// (otherwise a quick scroll lands on a still photo). Phones keep the original pacing. Both fetch the
// remaining clips in the background, nearest first and one at a time (see letsScroll.js).
const isDesktop = () => window.matchMedia("(min-width: 861px) and (hover: hover) and (pointer: fine)").matches;
const PHONE = { diveScroll: 1.2, preloadAll: true };
const DESKTOP = { diveScroll: 0.85, ease: 0.32, lookahead: 2.5, preloadAll: true };

const HomeFilm = () => {
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const el = ref.current;
    // While the film fills the screen the navbar turns transparent (see Navbar.css).
    const setLive = (live) => document.body.classList.toggle("film-live", live);
    setLive(true);
    const desktop = isDesktop();
    const destroy = mountLetsScroll(el, {
      nav: false,
      atmosphere: false,
      crossfade: 0.08,
      ...(desktop ? DESKTOP : PHONE),
      hint: "Scroll to explore",
      sections: SECTIONS.map(({ desktop: d, ...s }) => (desktop && d ? { ...s, ...d } : s)),
      connectors: [],
      onPast: (past) => setLive(!past),
    });

    // The engine renders plain links; route internal ones through React Router.
    const onClick = (e) => {
      const a = e.target.closest("a[href^='/']");
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigate(a.getAttribute("href"));
    };
    el.addEventListener("click", onClick);

    return () => {
      el.removeEventListener("click", onClick);
      destroy();
      setLive(false);
    };
  }, [navigate]);

  return (
    <>
      <h1 className="visually-hidden">AutoInnovates: rent the car next door</h1>
      <section ref={ref} className="home-film" aria-label="AutoInnovates in six scenes" />
    </>
  );
};

export default HomeFilm;

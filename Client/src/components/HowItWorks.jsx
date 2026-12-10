import { useEffect, useState } from "react";
import PageHero from "./PageHero";
import Button from "./ui/Button";
import Chip from "./ui/Chip";

const RENTER_STEPS = [
  {
    icon: "bi-search",
    title: "Find a car",
    text: "Search by city and dates. Every listing shows the real price per day, the host, photos and reviews from past renters.",
  },
  {
    icon: "bi-send",
    title: "Send a request",
    text: "Pick your days and send a request. Nothing is charged yet. The host gets your request and decides before your trip starts.",
  },
  {
    icon: "bi-check2-circle",
    title: "Get approved, then pay",
    text: "Once the host approves, pay by card online or choose to pay in cash when you pick up the car.",
  },
  {
    icon: "bi-key",
    title: "Pick up and drive",
    text: "Meet the host, take the keys and go. After the trip, leave a review to help the next renter.",
  },
];

const HOST_STEPS = [
  {
    icon: "bi-car-front",
    title: "List your car",
    text: "Add the details, a few photos and your price per day. You can pause the listing whenever you need the car.",
  },
  {
    icon: "bi-inbox",
    title: "Review requests",
    text: "See who wants the car and when. Approve or decline each request. Block any days the car isn't free.",
  },
  {
    icon: "bi-people",
    title: "Hand over the keys",
    text: "Meet your renter at pickup. If they chose cash, collect the total shown on the booking.",
  },
  {
    icon: "bi-graph-up-arrow",
    title: "Track your earnings",
    text: "Mark trips completed and follow your earnings month by month on your hosting dashboard.",
  },
];

const FAQ = [
  {
    q: "When do I pay?",
    a: "Only after the host approves your request. You can pay by card on a secure Stripe checkout page, or in cash when you pick up the car.",
  },
  {
    q: "What if the host doesn't answer?",
    a: "If a request isn't answered before the trip date, it expires on its own and you aren't charged. You can request another car.",
  },
  {
    q: "Can I cancel?",
    a: "Yes, any time before the trip starts, from Your trips. If you already paid by card, the payment is refunded.",
  },
  {
    q: "How long can I rent for?",
    a: "From one day up to 60 days, and up to a year in advance.",
  },
  {
    q: "Who can leave reviews?",
    a: "Only renters who have completed a trip with the car, so every review comes from a real trip.",
  },
  {
    q: "Something went wrong. Who do I contact?",
    a: "Open a support ticket from the Help page. You'll get replies by email and can follow the conversation there.",
  },
];

function Steps({ steps }) {
  return (
    <ol className="tw:m-0 tw:grid tw:list-none tw:gap-4 tw:p-0 tw:sm:grid-cols-2 tw:lg:grid-cols-4">
      {steps.map((s, i) => (
        <li key={s.title} className="tw:rounded-lg tw:border tw:border-border tw:bg-surface tw:p-6">
          <div className="tw:flex tw:items-center tw:justify-between">
            <span className="tw:flex tw:size-11 tw:items-center tw:justify-center tw:rounded-pill tw:bg-primary-soft tw:text-xl" aria-hidden="true">
              <i className={`bi ${s.icon}`} />
            </span>
            <span className="tw:text-sm tw:font-bold tw:text-text-muted">Step {i + 1}</span>
          </div>
          <h3 className="tw:mt-5 tw:mb-0 tw:text-lg tw:font-bold">{s.title}</h3>
          <p className="tw:mt-2 tw:mb-0 tw:text-[0.9375rem] tw:text-text-muted">{s.text}</p>
        </li>
      ))}
    </ol>
  );
}

const HowItWorks = () => {
  const [side, setSide] = useState("renter");

  useEffect(() => {
    document.title = "How it works · AutoInnovates";
  }, []);

  return (
    <main>
      <PageHero
        image="keys"
        eyebrow="How it works"
        title="Book the car. Meet the owner. Drive."
        actions={
          <>
            <Button to="/cars" size="lg">
              Find a car
            </Button>
            <Button to="/become-host" size="lg" variant="secondary">
              List your car
            </Button>
          </>
        }
      >
        AutoInnovates connects people who need a car with neighbours who have one. No rental counter, no surprise fees.
      </PageHero>

      <section className="tw:mx-auto tw:max-w-6xl tw:px-5 tw:py-16 tw:md:px-8 tw:md:py-24">
        <div className="tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-4">
          <h2 className="tw:m-0 tw:text-3xl tw:font-extrabold tw:tracking-tight tw:md:text-4xl">
            {side === "renter" ? "Renting a car" : "Hosting your car"}
          </h2>
          <div className="tw:flex tw:gap-2" role="group" aria-label="Show steps for">
            <Chip active={side === "renter"} onClick={() => setSide("renter")}>
              I want to rent
            </Chip>
            <Chip active={side === "host"} onClick={() => setSide("host")}>
              I want to host
            </Chip>
          </div>
        </div>
        <div className="tw:mt-8">
          <Steps steps={side === "renter" ? RENTER_STEPS : HOST_STEPS} />
        </div>
      </section>

      <section className="tw:border-y tw:border-border tw:bg-surface">
        <div className="tw:mx-auto tw:grid tw:max-w-6xl tw:gap-10 tw:px-5 tw:py-16 tw:md:grid-cols-[1fr_2fr] tw:md:px-8 tw:md:py-24">
          <div>
            <h2 className="tw:m-0 tw:text-3xl tw:font-extrabold tw:tracking-tight tw:md:text-4xl">Good to know</h2>
            <p className="tw:mt-3 tw:mb-0 tw:text-text-muted">The questions people ask before their first trip.</p>
          </div>
          <div className="tw:divide-y tw:divide-border tw:border-y tw:border-border">
            {FAQ.map((f) => (
              <details key={f.q} className="tw:group tw:py-5">
                <summary className="tw:flex tw:cursor-pointer tw:list-none tw:items-center tw:justify-between tw:gap-4 tw:text-lg tw:font-semibold tw:[&::-webkit-details-marker]:hidden">
                  {f.q}
                  <i className="bi bi-plus-lg tw:shrink-0 tw:transition-transform tw:duration-150 tw:group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="tw:mt-3 tw:mb-0 tw:max-w-2xl tw:text-text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="tw:mx-auto tw:max-w-6xl tw:px-5 tw:py-16 tw:text-center tw:md:px-8 tw:md:py-24">
        <h2 className="tw:m-0 tw:text-3xl tw:font-extrabold tw:tracking-tight tw:md:text-4xl">Ready when you are</h2>
        <p className="tw:mx-auto tw:mt-3 tw:mb-0 tw:max-w-md tw:text-text-muted">Browse cars near you. You won't be charged until a host says yes.</p>
        <div className="tw:mt-7">
          <Button to="/cars" size="lg">
            Browse cars
          </Button>
        </div>
      </section>
    </main>
  );
};

export default HowItWorks;

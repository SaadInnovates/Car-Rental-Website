import { FaArrowRight, FaSearch } from "react-icons/fa";
import Button from "./ui/Button";
import CarCard from "./ui/CarCard";

/** Development-only page (/design) showing the shared UI pieces with sample data. */
const sample = [
  { id: 1, brand: "Toyota", model: "Corolla Altis", year: 2022, car_type: "Sedan", city: "Lahore", price_per_day: 45, seats: 5, transmission: "Automatic", fuel_type: "Petrol", rating: 4.9, review_count: 24, image_url: "/film/host.webp" },
  { id: 2, brand: "Kia", model: "Sportage", year: 2023, car_type: "SUV", city: "Islamabad", price_per_day: 75, seats: 5, transmission: "Automatic", fuel_type: "Hybrid", rating: 4.6, review_count: 8, image_url: "/film/road.webp" },
  { id: 3, brand: "Suzuki", model: "Swift", year: 2021, car_type: "Hatchback", city: "Karachi", price_per_day: 28, seats: 5, transmission: "Manual", fuel_type: "Petrol", rating: 0, review_count: 0, image_url: "/film/overlook.webp" },
  { id: 4, brand: "Honda", model: "Civic RS Turbo Limited Edition", year: 2023, car_type: "Sedan", city: "Rawalpindi", price_per_day: 60, seats: 5, transmission: "Automatic", fuel_type: "Petrol", rating: 4.7, review_count: 15, image_url: null },
];

function Section({ title, children }) {
  return (
    <section className="tw:mb-14">
      <h2 className="tw:mb-5 tw:text-xl tw:font-bold">{title}</h2>
      {children}
    </section>
  );
}

export default function DesignPreview() {
  return (
    <main className="tw:mx-auto tw:max-w-6xl tw:px-5 tw:py-10 tw:md:px-8">
      <h1 className="tw:mb-2 tw:text-3xl tw:font-extrabold tw:tracking-tight">Design preview</h1>
      <p className="tw:mb-12 tw:text-text-muted">Shared components with sample data. Not part of the production build.</p>

      <Section title="Buttons">
        <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-3">
          <Button>Request to book</Button>
          <Button variant="secondary">Contact host</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="inverse">
            Browse cars <FaArrowRight className="tw:size-3.5" aria-hidden="true" />
          </Button>
        </div>
        <div className="tw:mt-4 tw:flex tw:flex-wrap tw:items-center tw:gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">
            <FaSearch className="tw:size-4" aria-hidden="true" /> Large
          </Button>
          <Button loading>Booking…</Button>
          <Button disabled>Disabled</Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
        </div>
        <div className="tw:mt-6 tw:max-w-sm">
          <Button size="lg" block>
            Request to book
          </Button>
        </div>
      </Section>

      <Section title="Car cards">
        <div className="tw:grid tw:grid-cols-1 tw:gap-x-6 tw:gap-y-10 tw:sm:grid-cols-2 tw:lg:grid-cols-4">
          {sample.map((car, i) => (
            <CarCard key={car.id} car={car} tripDays={i === 1 ? 3 : 0} />
          ))}
        </div>
      </Section>
    </main>
  );
}

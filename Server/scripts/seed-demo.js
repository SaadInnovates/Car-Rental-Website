// Fills a database with realistic demo data: hosts, renters, a support admin, cars with photos,
// bookings in every status (with payments), reviews, blocked dates and support conversations,
// spread over the last months so dashboards, charts and lists all have something to show.
//
// Usage (from Server/):
//   DEMO_PASSWORD='…' node scripts/seed-demo.js --images <folder> --yes
//   add --reset to delete the previous demo data first (also removes its photos from storage)
//
// Demo accounts all use @example.com addresses (a reserved domain, so mail to them goes nowhere)
// and share DEMO_PASSWORD. Rows are inserted directly, so no emails are sent while seeding.
// Photos: <folder>/<car slug>/*.jpg|png|webp (sorted by name; the first is the cover) and
// optionally <folder>/avatars/<user slug>.jpg|png|webp. A car without a folder gets no photos.
import fs from "node:fs/promises";
import path from "node:path";
import { pool, closeDb } from "../src/db/client.js";
import { storage } from "../src/lib/storage.js";
import { processAvatar, processCarImage } from "../src/lib/images.js";
import { hashPassword } from "../src/modules/auth/auth.service.js";
import { daysBetween, multiplyMoney } from "../src/lib/sql.js";

const DOMAIN = "example.com";
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

// ---------- people ----------
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const person = (name, role, joinedDaysAgo, extra = {}) => ({
  name,
  role,
  joinedDaysAgo,
  slug: slug(name),
  email: `${slug(name).replace(/-/g, ".")}@${DOMAIN}`,
  verified: true,
  ...extra,
});

const PEOPLE = [
  person("Nadia Hussain", "admin", 450, { phone: "+92 300 1112233" }),
  person("Ayesha Khan", "host", 400, { phone: "+92 321 4567890" }),
  person("Bilal Ahmed", "host", 385, { phone: "+92 333 2223344" }),
  person("Hina Shah", "host", 370, { phone: "+92 345 7788990" }),
  person("Usman Tariq", "host", 330),
  person("Fatima Noor", "host", 220, { phone: "+92 312 9988776" }),
  person("Sara Malik", "user", 380, { phone: "+92 301 5544332" }),
  person("Ali Raza", "user", 360),
  person("Zara Ali", "user", 300, { phone: "+92 322 1234567" }),
  person("Omar Farooq", "user", 250),
  person("Hamza Iqbal", "user", 120),
  person("Mahnoor Butt", "user", 95, { phone: "+92 334 6655443" }),
  person("Ahmed Siddiqui", "user", 75),
  person("Iqra Javed", "user", 21),
  person("Danish Qureshi", "user", 9),
  person("Rabia Anwar", "user", 4, { verified: false }), // signed up, never verified
  person("Kamran Yousaf", "host", 3), // new host, no cars yet: the empty hosting dashboard
  person("Sana Mirza", "user", 2), // new renter, no trips yet: the empty trips page
];

// A deterministic random source, so every run produces the same demo history.
function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261211);
const between = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
const pickOne = (list) => list[Math.floor(rand() * list.length)];

// More renters, joined at different times over the past year (fills "People" and the history).
const MORE_RENTERS = [
  "Asad Mehmood", "Maryam Aslam", "Faisal Karim", "Sadia Rehman", "Junaid Akhtar", "Ayesha Siddiqa",
  "Hassan Raza", "Noor Fatima", "Waqas Ali", "Hira Saleem", "Shahzaib Khan", "Amna Tariq",
  "Imran Haider", "Sobia Nawaz", "Talha Javed", "Mehwish Hayat", "Saad Qamar", "Komal Rizwan",
  "Adeel Abbas", "Fiza Batool", "Rehan Sheikh", "Laiba Imtiaz", "Zain Ul Abideen", "Anum Shahid",
];
MORE_RENTERS.forEach((name, i) => PEOPLE.push(person(name, "user", Math.round(395 - i * 16.5 + between(-6, 6)))));
const P = Object.fromEntries(PEOPLE.map((p) => [p.slug, p]));

// ---------- cars ----------
const F = {
  basic: { Safety: { airbags: true, abs: true }, Comfort: { ac: true, bluetooth: true, usb_ports: true } },
  mid: {
    Safety: { airbags: true, abs: true, backup_camera: true, traction_control: true },
    Comfort: { ac: true, bluetooth: true, usb_ports: true },
    Convenience: { keyless_entry: true, push_start: true, parking_sensors: true, auto_headlights: true },
  },
  top: {
    Safety: { airbags: true, abs: true, backup_camera: true, blind_spot_monitor: true, traction_control: true },
    Comfort: { ac: true, premium_audio: true, bluetooth: true, usb_ports: true, sunroof: true },
    Convenience: { keyless_entry: true, push_start: true, parking_sensors: true, cruise_control: true, auto_headlights: true },
  },
};

const car = (host, brand, model, year, type, city, price, transmission, fuel, seats, features, description, extra = {}) => ({
  host,
  brand,
  model,
  year,
  type,
  city,
  price,
  transmission,
  fuel,
  seats,
  features,
  description,
  slug: slug(`${brand} ${model}`),
  ...extra,
});

const CARS = [
  car("ayesha-khan", "Toyota", "Corolla Altis", 2022, "Sedan", "Lahore", 45, "Automatic", "Petrol", 5, F.mid,
    "My daily car, kept spotless and serviced at Toyota every 5,000 km. Smooth on the motorway and easy to park in DHA. Pickup from Phase 5."),
  car("ayesha-khan", "Honda", "Civic RS", 2023, "Sedan", "Lahore", 60, "Automatic", "Petrol", 5, F.top,
    "Turbo Civic with the RS kit, sunroof and a proper sound system. Great for weddings and weekend trips to Murree."),
  car("ayesha-khan", "Mercedes-Benz", "C 200", 2021, "Luxury", "Lahore", 160, "Automatic", "Petrol", 5, F.top,
    "For the days that need to feel special. Leather, ambient lighting and a quiet cabin. Please no smoking and no food inside."),
  car("bilal-ahmed", "Suzuki", "Alto VXL AGS", 2023, "Hatchback", "Karachi", 18, "Automatic", "Petrol", 4, F.basic,
    "Light, cheap to run and fits anywhere in Saddar. Auto gearbox, chilled AC. Perfect for getting around the city."),
  car("bilal-ahmed", "Kia", "Sportage AWD", 2022, "Crossover", "Karachi", 70, "Automatic", "Petrol", 5, F.top,
    "All-wheel drive with panoramic roof. Plenty of boot space for family trips to the beach or up the coastal highway."),
  car("bilal-ahmed", "Honda", "City Aspire", 2022, "Sedan", "Karachi", 35, "Automatic", "Petrol", 5, F.mid,
    "Reliable and economical. Cruise control makes the Hyderabad run easy. Pickup near Shahrah-e-Faisal."),
  car("bilal-ahmed", "Toyota", "Prius", 2019, "Hatchback", "Karachi", 40, "Automatic", "Hybrid", 5, F.mid,
    "Hybrid that does 25 km per litre in traffic. Currently paused while it is in for new tyres.", { available: false }),
  car("hina-shah", "Toyota", "Fortuner Legender", 2022, "SUV", "Islamabad", 110, "Automatic", "Diesel", 7, F.top,
    "Seven seats, 4x4 and built for the north. Naran, Hunza or Skardu: it has done them all. Snow chains available on request."),
  car("hina-shah", "MG", "HS PHEV", 2023, "Crossover", "Islamabad", 85, "Automatic", "Hybrid", 5, F.top,
    "Plug-in hybrid: the first 50 km are electric. Charged and ready at pickup in F-11."),
  car("hina-shah", "BYD", "Atto 3", 2024, "SUV", "Islamabad", 90, "Automatic", "Electric", 5, F.top,
    "Fully electric, around 400 km per charge. I'll show you the fast chargers on the motorway before you go."),
  car("usman-tariq", "Hyundai", "Tucson", 2023, "Crossover", "Lahore", 72, "Automatic", "Petrol", 5, F.top,
    "Comfortable crossover with a big boot. Child seat available if you ask when you book."),
  car("usman-tariq", "Toyota", "Hilux Revo", 2021, "Pickup", "Multan", 95, "Automatic", "Diesel", 5, F.mid,
    "Workhorse pickup for moving house or a farm visit. Bed liner and tie-down straps included."),
  car("usman-tariq", "Toyota", "Hiace Grand Cabin", 2020, "Van", "Lahore", 120, "Manual", "Diesel", 12, F.basic,
    "Twelve seats for family events, airport runs with luggage or a team trip. AC in both rows."),
  car("fatima-noor", "Toyota", "Yaris", 2022, "Sedan", "Rawalpindi", 32, "Manual", "Petrol", 5, F.mid,
    "Manual Yaris, light on fuel and easy to drive. Pickup near Saddar, Rawalpindi."),
  car("fatima-noor", "Suzuki", "Cultus VXL", 2021, "Hatchback", "Rawalpindi", 22, "Manual", "Petrol", 5, F.basic,
    "Simple, dependable hatchback for city errands and short trips to Islamabad."),
  car("fatima-noor", "Honda", "BR-V", 2022, "Crossover", "Faisalabad", 42, "Automatic", "Petrol", 7, F.mid,
    "Seven seats without the size of a big SUV. Good ground clearance for village roads."),
  car("fatima-noor", "Suzuki", "Wagon R VXL", 2020, "Hatchback", "Multan", 15, "Manual", "CNG", 5, F.basic,
    "Runs on CNG and petrol, so it costs almost nothing per kilometre. Tall roof, lots of headroom."),
];

// ---------- bookings ----------
// Each entry: renter, car slug, start offset from today (days), length (days), status, payment.
// Payment: null (none yet), "cash" | "card" (+ status implied by the booking status).
const today = new Date();
today.setUTCHours(0, 0, 0, 0);
const iso = (offset) => new Date(today.getTime() + offset * 86_400_000).toISOString().slice(0, 10);
const b = (renter, carSlug, start, days, status, pay = null, extra = {}) => ({ renter, carSlug, start, days, status, pay, ...extra });

const BOOKINGS = [
  // Sara Malik: one of every state, for "Your trips"
  b("sara-malik", "toyota-corolla-altis", -150, 3, "completed", "cash", { review: [5, "Spotless car and Ayesha was on time at pickup. Would book again."] }),
  b("sara-malik", "kia-sportage-awd", -95, 4, "completed", "card", { review: [4, "Great for our beach trip. A small scratch was already noted at pickup, all fair."] }),
  b("sara-malik", "toyota-fortuner-legender", -40, 5, "completed", "card", { review: [5, "Took it to Hunza and it never missed a beat. Hina's tips on the route were gold."] }),
  b("sara-malik", "honda-civic-rs", -18, 2, "cancelled", "card", { refunded: true }),
  b("sara-malik", "hyundai-tucson", -12, 3, "rejected"),
  b("sara-malik", "suzuki-cultus-vxl", -6, 2, "expired"),
  b("sara-malik", "toyota-corolla-altis", -1, 3, "approved", "cash"), // on a trip right now
  b("sara-malik", "mg-hs-phev", 9, 3, "approved", "card"),
  b("sara-malik", "honda-civic-rs", 16, 2, "approved"), // approved, payment not chosen yet
  b("sara-malik", "byd-atto-3", 24, 4, "pending"),

  // Ayesha's cars: requests waiting, upcoming trips, and a history for the earnings chart
  b("ali-raza", "toyota-corolla-altis", 6, 2, "pending"),
  b("omar-farooq", "honda-civic-rs", 4, 3, "pending"),
  b("hamza-iqbal", "mercedes-benz-c-200", 11, 1, "pending"),
  b("zara-ali", "mercedes-benz-c-200", 3, 2, "approved", "card"),
  b("mahnoor-butt", "honda-civic-rs", 7, 2, "approved", "cash"),
  b("ali-raza", "toyota-corolla-altis", -170, 4, "completed", "cash", { review: [4, "Comfortable and clean. Pickup took a little longer than planned."] }),
  b("zara-ali", "honda-civic-rs", -128, 2, "completed", "card", { review: [5, "The RS is so much fun. Ayesha even left a phone holder for me."] }),
  b("omar-farooq", "mercedes-benz-c-200", -110, 1, "completed", "card", { review: [5, "Used it for my brother's wedding. Looked and drove beautifully."] }),
  b("hamza-iqbal", "toyota-corolla-altis", -75, 5, "completed", "cash"),
  b("mahnoor-butt", "honda-civic-rs", -60, 3, "completed", "card", { review: [4, "Smooth drive to Murree. Fuel was full at pickup as promised."] }),
  b("ahmed-siddiqui", "mercedes-benz-c-200", -33, 2, "completed", "card", { review: [3, "Lovely car, but I waited 40 minutes at pickup."] }),
  b("zara-ali", "toyota-corolla-altis", -22, 3, "completed", "card"),
  b("iqra-javed", "honda-civic-rs", -9, 2, "completed", "cash", { review: [5, "First time renting from someone and it was so easy."] }),
  b("omar-farooq", "toyota-corolla-altis", -30, 2, "rejected"),
  b("ahmed-siddiqui", "honda-civic-rs", 20, 3, "cancelled"),

  // Bilal (Karachi)
  b("omar-farooq", "suzuki-alto-vxl-ags", -140, 6, "completed", "cash", { review: [4, "Cheap and cheerful, perfect for Karachi traffic."] }),
  b("zara-ali", "kia-sportage-awd", -55, 3, "completed", "card", { review: [5, "Spacious and the panoramic roof is lovely at night."] }),
  b("hamza-iqbal", "honda-city-aspire", -100, 4, "completed", "cash", { review: [4, "No complaints, fuel efficient."] }),
  b("ali-raza", "honda-city-aspire", -20, 2, "completed", "cash"),
  b("mahnoor-butt", "kia-sportage-awd", 5, 4, "approved", "card"),
  b("danish-qureshi", "suzuki-alto-vxl-ags", 8, 2, "pending"),
  b("ali-raza", "toyota-prius", -200, 3, "completed", "cash", { review: [4, "Barely used any fuel all weekend."] }),

  // Hina (Islamabad)
  b("ali-raza", "toyota-fortuner-legender", -120, 6, "completed", "card", { review: [5, "Skardu in comfort. Hina checked in with us on the way."] }),
  b("hamza-iqbal", "toyota-fortuner-legender", -70, 4, "completed", "card", { review: [4, "Powerful and safe on the mountain roads."] }),
  b("mahnoor-butt", "byd-atto-3", -26, 2, "completed", "card", { review: [5, "My first EV. Silent, quick and the charging stops were easy."] }),
  b("omar-farooq", "mg-hs-phev", -48, 3, "completed", "cash", { review: [4, "Nice mix of electric in the city and petrol on the motorway."] }),
  b("iqra-javed", "toyota-fortuner-legender", 13, 5, "approved", "cash"),
  b("ahmed-siddiqui", "byd-atto-3", 10, 2, "pending"),
  b("zara-ali", "toyota-fortuner-legender", -14, 3, "expired"),

  // Usman (Lahore / Multan)
  b("zara-ali", "hyundai-tucson", -85, 3, "completed", "card", { review: [5, "Child seat was already installed. Thoughtful host."] }),
  b("ahmed-siddiqui", "toyota-hilux-revo", -45, 1, "completed", "cash", { review: [4, "Moved my whole flat in one day."] }),
  b("hamza-iqbal", "toyota-hiace-grand-cabin", -38, 2, "completed", "cash", { review: [5, "Whole family to the wedding in one van."] }),
  b("omar-farooq", "hyundai-tucson", 14, 4, "pending"),
  b("ali-raza", "toyota-hiace-grand-cabin", 2, 1, "approved", "cash"),

  // Fatima (Rawalpindi / Faisalabad / Multan)
  b("mahnoor-butt", "toyota-yaris", -90, 3, "completed", "cash", { review: [4, "Manual took a minute to get used to, but a solid car."] }),
  b("danish-qureshi", "toyota-yaris", -5, 2, "completed", "cash"),
  b("ahmed-siddiqui", "honda-br-v", -65, 4, "completed", "card", { review: [5, "Seven of us, no problem at all."] }),
  b("iqra-javed", "suzuki-wagon-r-vxl", -15, 3, "completed", "cash", { review: [3, "Does the job. The AC is weak in the afternoon."] }),
  b("hamza-iqbal", "suzuki-cultus-vxl", 12, 2, "approved"),
  b("zara-ali", "honda-br-v", 18, 3, "pending"),
];

// A year of past trips on every car, generated around the hand-written ones above, so the host
// "Earnings by month" chart has all 12 months and the admin totals look like a running business.
const REVIEW_TEXT = {
  5: ["Spotless and exactly as described.", "Smooth pickup and return. Would book again.", "The host was friendly and on time.",
    "Perfect for our family trip.", "Great car, great host."],
  4: ["Good car, a few small marks but nothing serious.", "Pickup took a little while, otherwise great.", "Comfortable and clean."],
  3: ["It did the job. The AC could be stronger.", "Fine for the price.", "Fuel was low at pickup."],
  2: ["The car wasn't very clean inside.", "Host was late at pickup and return."],
  1: ["Not what the photos showed."],
};
function generatedHistory() {
  const out = [];
  const renters = PEOPLE.filter((p) => p.role === "user" && p.verified && p.slug !== "sana-mirza");
  const busy = new Map(); // renter → [start, end] of their trips, so nobody is in two cars at once
  for (const x of BOOKINGS) busy.set(x.renter, [...(busy.get(x.renter) ?? []), [x.start, x.start + x.days - 1]]);
  const reviewed = new Set(BOOKINGS.filter((x) => x.review).map((x) => `${x.renter}|${x.carSlug}`));
  CARS.forEach((c, i) => {
    const listedAgo = P[c.host].joinedDaysAgo - 5 - i;
    const taken = BOOKINGS.filter((x) => x.carSlug === c.slug).map((x) => [x.start, x.start + x.days - 1]);
    const popular = c.price < 50 ? [4, 16] : c.price < 100 ? [7, 24] : [12, 34]; // days between trips
    let cursor = listedAgo - between(2, 12); // days ago the next trip starts
    while (cursor > 6) {
      const days = pickOne([1, 2, 2, 3, 3, 3, 4, 5, 7]);
      const start = -cursor;
      const end = start + days - 1;
      cursor -= days + between(...popular);
      if (end > -3 || taken.some(([s, e]) => start <= e + 1 && end >= s - 1)) continue;
      const who = renters.filter(
        (p) => p.joinedDaysAgo > -start + 3 && !(busy.get(p.slug) ?? []).some(([s, e]) => start <= e && end >= s)
      );
      if (!who.length) continue;
      const renter = pickOne(who).slug;
      busy.set(renter, [...(busy.get(renter) ?? []), [start, end]]);
      const roll = rand();
      const status = roll < 0.8 ? "completed" : roll < 0.88 ? "cancelled" : roll < 0.94 ? "rejected" : "expired";
      const pay = status === "completed" ? pickOne(["cash", "card", "card"]) : status === "cancelled" && rand() < 0.5 ? "card" : null;
      const extra = status === "cancelled" && pay ? { refunded: true } : {};
      if (status === "completed" && rand() < 0.5 && !reviewed.has(`${renter}|${c.slug}`)) {
        const r = rand();
        const rating = r < 0.52 ? 5 : r < 0.82 ? 4 : r < 0.93 ? 3 : r < 0.98 ? 2 : 1;
        extra.review = [rating, pickOne(REVIEW_TEXT[rating])];
        reviewed.add(`${renter}|${c.slug}`);
      }
      out.push(b(renter, c.slug, start, days, status, pay, extra));
    }
  });
  return out;
}
BOOKINGS.push(...generatedHistory());

// Dates hosts blocked on their calendars
const BLOCKED = [
  ["toyota-corolla-altis", [10, 11, 12]],
  ["honda-civic-rs", [26, 27]],
  ["toyota-fortuner-legender", [22, 23, 24, 25]],
  ["hyundai-tucson", [5]],
];

// Support conversations: [person, subject, message, status, daysAgo, replies[[author, staff, text, daysAgo]]]
const TICKETS = [
  ["sara-malik", "Card payment went through twice", "I paid for my MG HS booking by card and my bank app shows the charge twice. Can you check?", "open", 0.2, []],
  ["ali-raza", "Host hasn't answered my request", "I requested the Corolla two days ago and it still says waiting for host. Is there anything I can do?", "in_progress", 1.5, [
    ["nadia-hussain", true, "Hi Ali, hosts have until your start date to answer. I've sent Ayesha a reminder. If it expires you won't be charged anything.", 1.2],
  ]],
  ["ayesha-khan", "How do cash payments reach me?", "If a renter picks cash on pickup, do I mark it as paid somewhere?", "in_progress", 3, [
    ["nadia-hussain", true, "Hi Ayesha, the renter pays you in person at pickup. When the trip ends, press Complete on the booking and the payment is recorded as paid.", 2.5],
    ["ayesha-khan", false, "Got it, thanks! And for card payments?", 2.4],
    ["nadia-hussain", true, "Card payments are collected when the renter checks out and show as Paid on the booking straight away.", 2.1],
  ]],
  ["zara-ali", "Can I change my trip dates?", "I booked the Fortuner but my flight moved by one day.", "closed", 12, [
    ["nadia-hussain", true, "Hi Zara, dates can't be edited once a request is sent. Cancel it and send a new request with the new dates; nothing is charged for a pending request.", 11.8],
    ["zara-ali", false, "Done, thank you for the quick help!", 11.5],
  ]],
  ["omar-farooq", "Verification email didn't arrive", "I signed up but never got the email to verify my account.", "closed", 160, [
    ["nadia-hussain", true, "Hi Omar, it was in your spam folder. I've resent it; please mark it as not spam.", 159.8],
  ]],
  ["bilal-ahmed", "Pausing my Prius for repairs", "My Prius is getting new tyres. How do I stop new requests without deleting it?", "closed", 8, [
    ["nadia-hussain", true, "Hi Bilal, open Hosting → Cars and switch the car to Paused. Existing trips stay; renters can't send new requests until you switch it back.", 7.7],
  ]],
  ["iqra-javed", "Wagon R AC was weak", "The AC in the Wagon R wasn't cooling well in the afternoon heat.", "open", 0.8, []],
];

// ---------- helpers ----------
const IMAGE_EXT = /\.(jpe?g|png|webp)$/i;
async function filesIn(dir) {
  try {
    return (await fs.readdir(dir)).filter((f) => IMAGE_EXT.test(f)).sort().map((f) => path.join(dir, f));
  } catch {
    return [];
  }
}
const ago = (days) => new Date(Date.now() - days * 86_400_000);

async function reset(client) {
  const like = `%@${DOMAIN}`;
  const { rows: cars } = await client.query("select c.id from cars c join users u on u.id = c.host_id where u.email like $1", [like]);
  const carIds = cars.map((c) => c.id);
  const { rows: keys } = await client.query(
    "select storage_key, thumb_key from car_images where car_id = any($1) union all select avatar_key, null from users where email like $2 and avatar_key is not null",
    [carIds, like]
  );
  await client.query("begin");
  await client.query("delete from bookings where car_id = any($1) or user_id in (select id from users where email like $2)", [carIds, like]);
  await client.query("delete from cars where id = any($1)", [carIds]);
  const { rowCount } = await client.query("delete from users where email like $1", [like]);
  await client.query("commit");
  for (const k of keys) await Promise.all([storage.remove(k.storage_key), storage.remove(k.thumb_key)]);
  console.log(`Removed the previous demo data: ${rowCount} users, ${carIds.length} cars, ${keys.length} images.`);
}

// ---------- main ----------
/** --preview: what would be inserted, without touching the database or storage. */
function preview() {
  const carOf = (slug) => CARS.find((c) => c.slug === slug);
  const byStatus = Object.groupBy(BOOKINGS, (x) => x.status);
  console.log(`People ${PEOPLE.length}, cars ${CARS.length}, bookings ${BOOKINGS.length}:`,
    Object.entries(byStatus).map(([k, v]) => `${v.length} ${k}`).join(", "), `| reviews ${BOOKINGS.filter((x) => x.review).length}`);
  for (const host of PEOPLE.filter((p) => p.role === "host")) {
    const months = {};
    for (const x of BOOKINGS.filter((x) => x.status === "completed" && carOf(x.carSlug).host === host.slug)) {
      const m = iso(x.start + x.days - 1).slice(0, 7);
      months[m] = (months[m] ?? 0) + x.days * carOf(x.carSlug).price;
    }
    console.log(host.name.padEnd(14), Object.keys(months).sort().map((m) => `${m.slice(2)}:$${months[m]}`).join(" "));
  }
}

async function main() {
  if (flag("preview")) return preview();
  const password = process.env.DEMO_PASSWORD;
  const imageDir = option("images");
  if (!flag("yes") || !password || password.length < 8 || !imageDir) {
    console.error("Usage: DEMO_PASSWORD='<8+ chars>' node scripts/seed-demo.js --images <folder> --yes [--reset]");
    process.exitCode = 1;
    return;
  }
  const host = new URL(process.env.DATABASE_URL).hostname;
  console.log(`Seeding demo data into ${host} (storage: ${storage.driver})`);

  const client = await pool.connect();
  try {
    const { rows: existing } = await client.query("select count(*)::int n from users where email like $1", [`%@${DOMAIN}`]);
    if (existing[0].n && !flag("reset")) {
      console.error(`There are already ${existing[0].n} demo users. Run again with --reset to replace them.`);
      process.exitCode = 1;
      return;
    }
    if (existing[0].n) await reset(client);

    const hash = await hashPassword(password);

    // People
    const ids = {};
    for (const p of PEOPLE) {
      const avatar = (await filesIn(path.join(imageDir, "avatars"))).find((f) => path.parse(f).name === p.slug);
      let avatarKey = null;
      if (avatar) {
        const img = await processAvatar(await fs.readFile(avatar));
        avatarKey = storage.newKey(`avatars/demo`, img.ext);
        await storage.put(avatarKey, img.buffer, img.mime);
      }
      const { rows } = await client.query(
        `insert into users (name, email, password_hash, role, is_verified, phone, avatar_key, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $8) returning id`,
        [p.name, p.email, hash, p.role, p.verified, p.phone ?? null, avatarKey, ago(p.joinedDaysAgo)]
      );
      ids[p.slug] = rows[0].id;
    }
    console.log(`People: ${PEOPLE.length} (${PEOPLE.filter((p) => p.role === "host").length} hosts, 1 admin)`);

    // Cars and photos
    const carIds = {};
    let photoCount = 0;
    const missing = [];
    for (const [i, c] of CARS.entries()) {
      const listed = ago(P[c.host].joinedDaysAgo - 5 - i);
      const { rows } = await client.query(
        `insert into cars (host_id, brand, model, year, car_type, city, price_per_day, description, seats, transmission, fuel_type,
                           features_json, is_available, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $14) returning id`,
        [ids[c.host], c.brand, c.model, c.year, c.type, c.city, c.price.toFixed(2), c.description, c.seats, c.transmission, c.fuel,
          JSON.stringify(c.features), c.available !== false, listed]
      );
      const carId = rows[0].id;
      carIds[c.slug] = { id: carId, price: c.price.toFixed(2), host: c.host };
      const photos = await filesIn(path.join(imageDir, c.slug));
      if (!photos.length) missing.push(c.slug);
      for (const [pos, file] of photos.entries()) {
        const { full, thumb } = await processCarImage(await fs.readFile(file));
        const key = storage.newKey(`cars/${carId}`, full.ext);
        const thumbKey = storage.newKey(`cars/${carId}/thumbs`, thumb.ext);
        await Promise.all([storage.put(key, full.buffer, full.mime), storage.put(thumbKey, thumb.buffer, thumb.mime)]);
        await client.query("insert into car_images (car_id, storage_key, thumb_key, position, created_at) values ($1, $2, $3, $4, $5)", [
          carId, key, thumbKey, pos, listed,
        ]);
        photoCount++;
      }
      process.stdout.write(`\rCars: ${i + 1}/${CARS.length}, photos: ${photoCount}`);
    }
    console.log(missing.length ? `\nNo photo folder for: ${missing.join(", ")}` : "");

    // Bookings, payments and reviews
    await client.query("begin");
    const counts = {};
    for (const bk of BOOKINGS) {
      const c = carIds[bk.carSlug];
      if (!c) throw new Error(`Unknown car ${bk.carSlug}`);
      const start = iso(bk.start);
      const end = iso(bk.start + bk.days - 1);
      const days = daysBetween(start, end);
      const total = multiplyMoney(c.price, days);
      // Requests for future trips were sent a few days ago; past trips were requested before they started.
      const future = bk.start > 0;
      const requested = ago(future ? 2 + (bk.start % 5) : -bk.start + 4);
      const decided = bk.status === "pending" ? requested : ago(future ? 0.3 + (bk.start % 3) * 0.4 : -bk.start + 2);
      const updated = bk.status === "completed" ? ago(Math.max(-(bk.start + bk.days), 0)) : decided;
      const { rows } = await client.query(
        `insert into bookings (user_id, car_id, start_date, end_date, days, price_per_day, total_price, status, created_at, updated_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id`,
        [ids[bk.renter], c.id, start, end, days, c.price, total, bk.status, requested, updated]
      );
      const bookingId = rows[0].id;
      counts[bk.status] = (counts[bk.status] ?? 0) + 1;

      if (bk.pay) {
        const method = bk.pay === "card" ? "card" : "cash_on_pickup";
        let status = "pending";
        if (bk.refunded) status = "refunded";
        else if (bk.status === "completed" || method === "card") status = "paid";
        const ref = method === "card" ? `cs_demo_${bookingId}` : null;
        await client.query(
          `insert into payments (booking_id, amount, method, status, provider_ref, provider_payment_id, paid_at, refunded_at, created_at)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [bookingId, total, method, status, ref, ref ? `pi_demo_${bookingId}` : null,
            status === "paid" || status === "refunded" ? decided : null, status === "refunded" ? updated : null, decided]
        );
      }
      if (bk.review) {
        const [rating, comment] = bk.review;
        const at = ago(Math.max(-(bk.start + bk.days) - 1, 0.5));
        await client.query(
          "insert into reviews (user_id, car_id, rating, comment, created_at, updated_at) values ($1, $2, $3, $4, $5, $5) on conflict do nothing",
          [ids[bk.renter], c.id, rating, comment, at]
        );
      }
    }
    for (const [carSlug, offsets] of BLOCKED) {
      for (const o of offsets) await client.query("insert into car_blocked_dates (car_id, date) values ($1, $2)", [carIds[carSlug].id, iso(o)]);
    }
    await client.query("commit");
    console.log(`Bookings: ${BOOKINGS.length} (${Object.entries(counts).map(([s, n]) => `${n} ${s}`).join(", ")})`);

    // Support
    for (const [who, subject, message, status, daysAgo, replies] of TICKETS) {
      const last = replies.length ? replies.at(-1)[3] : daysAgo;
      const { rows } = await client.query(
        "insert into support_tickets (user_id, subject, message, status, created_at, updated_at) values ($1, $2, $3, $4, $5, $6) returning id",
        [ids[who], subject, message, status, ago(daysAgo), ago(last)]
      );
      for (const [author, staff, text, at] of replies) {
        await client.query("insert into ticket_replies (ticket_id, author_id, is_staff, message, created_at) values ($1, $2, $3, $4, $5)", [
          rows[0].id, ids[author], staff, text, ago(at),
        ]);
      }
    }
    console.log(`Support requests: ${TICKETS.length}`);
    console.log(`Done. Every demo account signs in with DEMO_PASSWORD, e.g. ${P["sara-malik"].email} (renter), ${P["ayesha-khan"].email} (host), ${P["nadia-hussain"].email} (admin).`);
  } catch (err) {
    await client.query("rollback").catch(() => {});
    throw err;
  } finally {
    client.release();
    await closeDb();
  }
}

await main();

// Creates the first admin, or promotes an existing account.
// Usage: npm run db:seed:admin -- admin@example.com "Admin Name"
// The password is read from the ADMIN_PASSWORD environment variable (never from argv/shell history).
import { usersRepository } from "../src/modules/users/users.repository.js";
import { hashPassword } from "../src/modules/auth/auth.service.js";
import { closeDb } from "../src/db/client.js";

const [emailArg, name = "Administrator"] = process.argv.slice(2);
const password = process.env.ADMIN_PASSWORD;
const email = emailArg?.trim().toLowerCase();

if (!email) {
  console.error('Usage: ADMIN_PASSWORD=... npm run db:seed:admin -- <email> ["Name"]');
  process.exit(1);
}

try {
  const existing = await usersRepository.findByEmail(email);
  if (existing) {
    await usersRepository.update(existing.id, { role: "admin", is_verified: true });
    await usersRepository.bumpTokenVersion(existing.id);
    console.log(`Promoted ${email} to admin.`);
  } else {
    if (!password || password.length < 12) {
      console.error("Set ADMIN_PASSWORD (at least 12 characters) to create a new admin.");
      process.exitCode = 1;
    } else {
      await usersRepository.create({ name, email, password_hash: await hashPassword(password), role: "admin", is_verified: true });
      console.log(`Created admin ${email}.`);
    }
  }
} finally {
  await closeDb();
}

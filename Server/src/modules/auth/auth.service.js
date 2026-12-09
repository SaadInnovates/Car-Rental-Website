import bcrypt from "bcrypt";
import { db } from "../../db/client.js";
import { env } from "../../config/env.js";
import { badRequest, conflict, forbidden, unauthorized } from "../../lib/errors.js";
import { cache, tags } from "../../lib/cache.js";
import { createOneTimeToken, hashToken, signAccessToken } from "../../lib/tokens.js";
import { sendMailInBackground, templates } from "../../lib/mailer.js";
import { publicUser } from "../../lib/serializers.js";
import { usersRepository } from "../users/users.repository.js";
import { authRepository } from "./auth.repository.js";

const BCRYPT_COST = env.isTest ? 4 : 12; // tests only: keeps the suite fast
const VERIFY_TTL = 24 * 60 * 60 * 1000;
const RESET_TTL = 60 * 60 * 1000;
// Compared against when the email is unknown, so login takes the same time either way.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_COST);

export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_COST);

async function sendVerification(user) {
  const { raw, hash } = createOneTimeToken();
  await authRepository.issue({ userId: user.id, purpose: "verify_email", hash, ttlMs: VERIFY_TTL });
  const link = `${env.CLIENT_URL}/verify-email?token=${raw}`;
  sendMailInBackground({ to: user.email, ...templates.verifyEmail(link) });
}

export const authService = {
  async register({ name, email, password }) {
    if (await usersRepository.findByEmail(email)) {
      throw conflict("An account with this email already exists", "EMAIL_TAKEN");
    }
    const user = await usersRepository.create({ name, email, password_hash: await hashPassword(password) });
    await sendVerification(user);
    return publicUser(user);
  },

  async login({ email, password }) {
    const user = await usersRepository.findByEmail(email);
    const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
    if (!user || !ok) throw unauthorized("Incorrect email or password", "INVALID_CREDENTIALS");
    // Checked only after the password, so this doesn't reveal which emails are registered.
    if (!user.is_verified) throw forbidden("Please verify your email before signing in", "EMAIL_NOT_VERIFIED");
    return { token: signAccessToken(user), user: publicUser(user) };
  },

  async verifyEmail({ token }) {
    const userId = await authRepository.consume({ hash: hashToken(token), purpose: "verify_email" });
    if (!userId) throw badRequest("This verification link is invalid or has expired", "INVALID_TOKEN");
    const user = await usersRepository.update(userId, { is_verified: true });
    return { token: signAccessToken(user), user: publicUser(user) };
  },

  /** Always succeeds from the caller's view: never reveals whether the email exists. */
  async resendVerification({ email }) {
    const user = await usersRepository.findByEmail(email);
    if (user && !user.is_verified) await sendVerification(user);
  },

  async forgotPassword({ email }) {
    const user = await usersRepository.findByEmail(email);
    if (!user) return;
    const { raw, hash } = createOneTimeToken();
    await authRepository.issue({ userId: user.id, purpose: "reset_password", hash, ttlMs: RESET_TTL });
    const link = `${env.CLIENT_URL}/reset-password?token=${raw}`;
    sendMailInBackground({ to: user.email, ...templates.resetPassword(link) });
  },

  async resetPassword({ token, password }) {
    const password_hash = await hashPassword(password);
    await db.transaction(async (tx) => {
      const userId = await authRepository.consume({ hash: hashToken(token), purpose: "reset_password" }, tx);
      if (!userId) throw badRequest("This reset link is invalid or has expired", "INVALID_TOKEN");
      // The emailed link proves the address, so the account is verified too.
      await usersRepository.update(userId, { password_hash, is_verified: true }, tx);
      await usersRepository.bumpTokenVersion(userId, tx); // sign out everywhere
      return userId;
    }).then((userId) => cache.invalidate(tags.user(userId))); // after commit, so no old session survives in cache
  },

  async logoutAll(userId) {
    await usersRepository.bumpTokenVersion(userId);
  },
};

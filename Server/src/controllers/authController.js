import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import {
  createUser,
  getUserByEmail,
  markUserVerified,
  getUserById,
} from "../models/userModel.js";
import sendVerificationEmail from "../utils/sendVerificationEmail.js";

// --- Signup ---
const signup = async (req, res) => {
  const { name, email, password } = req.body;

  try {
    const existingUser = await getUserByEmail(email);
    if (existingUser)
      return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await createUser(name, email, hashedPassword);

    const verificationToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      {
        expiresIn: "24h",
      }
    );

    await sendVerificationEmail(email, verificationToken);

    res.status(201).json({
      message: "Signup successful. Check your email to verify your account.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        is_verified: user.is_verified,
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// --- Login ---
const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await getUserByEmail(email);
    if (!user)
      return res.status(400).json({ message: "Invalid email or password" });

    if (!user.is_verified)
      return res
        .status(403)
        .json({ message: "Please verify your email before logging in" });

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid)
      return res.status(400).json({ message: "Invalid email or password" });

    const token = jwt.sign(
      { userId: user.id, role: user.role, email: user.email },
      process.env.JWT_SECRET,
      {
        expiresIn: "24h",
      }
    );

    const { password: pwd, ...userWithoutPassword } = user;
    res.status(200).json({ user: userWithoutPassword, token });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// --- Verify Email ---
const verifyEmail = async (req, res) => {
  const { token } = req.query;
  if (!token)
    return res.status(400).json({ message: "Verification token is required" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const user = await getUserById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.is_verified)
      return res.status(400).json({ message: "Email already verified" });

    await markUserVerified(userId);

    res
      .status(200)
      .json({ message: "Email verified successfully. You can now log in." });
  } catch (err) {
    console.error("Email verification error:", err);
    res.status(400).json({ message: "Invalid or expired verification token" });
  }
};

// --- Resend Verification Email ---
const resendVerificationEmail = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await getUserByEmail(email);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.is_verified)
      return res.status(400).json({ message: "Email already verified" });

    const verificationToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );
    await sendVerificationEmail(email, verificationToken);

    res.status(200).json({ message: "Verification email resent successfully" });
  } catch (error) {
    console.error("Resend verification error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export { signup, login, verifyEmail, resendVerificationEmail };

import { updateUserPassword } from "../models/userModel.js";

import sendResetPasswordEmail from "../utils/sendResetPasswordEmail.js";

// --- Send reset password email ---
const requestPasswordReset = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await getUserByEmail(email);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Generate JWT for password reset (expires in 1h)
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    await sendResetPasswordEmail(email, token);

    return res
      .status(200)
      .json({ message: "Password reset email sent successfully" });
  } catch (err) {
    console.error("Password reset request error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

// --- Reset password using token ---
const resetPassword = async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password)
    return res.status(400).json({ message: "Token and password are required" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.userId;

    const hashedPassword = await bcrypt.hash(password, 10);
    const updatedUser = await updateUserPassword(userId, hashedPassword);

    if (!updatedUser)
      return res
        .status(500)
        .json({ message: "Failed to reset password. Try again." });

    return res.status(200).json({ message: "Password reset successfully!" });
  } catch (err) {
    console.error("Reset password error:", err);
    return res
      .status(400)
      .json({ message: "Invalid or expired token. Please try again." });
  }
};

export { requestPasswordReset, resetPassword };

import nodemailer from "nodemailer";

const sendResetPasswordEmail = async (email, token) => {
  // Create transporter using Gmail (or any SMTP service)
  const transporter = nodemailer.createTransport({
    service: "gmail", // or use your SMTP host
    auth: {
      user: process.env.EMAIL_USER, // your email
      pass: process.env.EMAIL_PASS, // app password if Gmail
    },
  });

  // Reset password URL (frontend link)
  const resetLink = `${process.env.CLIENT_URL}/reset-password?token=${token}`;

  // Mail options
  const mailOptions = {
    from: `"AUTOINNOVATES" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Reset Your Password",
    html: `
      <h2>Password Reset Request</h2>
      <p>You requested a password reset.</p>
      <p>Click the link below to set a new password. This link expires in 1 hour.</p>
      <a href="${resetLink}">Reset Password</a>
      <p>If you didn't request this, you can safely ignore this email.</p>
    `,
    text: `Reset your password by clicking the link: ${resetLink}`,
  };

  await transporter.sendMail(mailOptions);
  console.log(`Password reset email sent to ${email}`);
};

export default sendResetPasswordEmail;

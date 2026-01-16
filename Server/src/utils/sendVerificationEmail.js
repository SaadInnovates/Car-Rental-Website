import nodemailer from "nodemailer";

const sendVerificationEmail = async (email, token) => {
  // Create email transporter

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  // Verification URL
  const verificationLink = `${process.env.CLIENT_URL}/verify-email?token=${token}`;

  // Send email
  await transporter.sendMail({
    from: `"AUTOINNOVATES" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: "Verify your email address",
    html: `
      <h2>Email Verification</h2>
      <p>Thank you for signing up.</p>
      <p>Please click the link below to verify your email:</p>
      <a href="${verificationLink}">Verify Email</a>
      <p>This link will expire in 24 hours.</p>
    `,
    text: `Please verify your email by clicking this link: ${verificationLink}`,
  });

  console.log(`Verification email sent to ${email}`);
};

export default sendVerificationEmail;

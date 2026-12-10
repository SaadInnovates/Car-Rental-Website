import { useState } from "react";
import { Link } from "react-router-dom";
import { authApi } from "../api";
import AuthShell from "./AuthShell";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Field from "./ui/Field";
import { textLink } from "./ui/styles";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await authApi.forgotPassword(email);
      setSentTo(email.trim());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const footer = (
    <>
      Remembered it?{" "}
      <Link to="/login" className={textLink}>
        Back to sign in
      </Link>
    </>
  );

  if (sentTo) {
    return (
      <AuthShell
        title="Check your email"
        subtitle={
          <>
            If an account uses <strong className="tw:text-text">{sentTo}</strong>, a reset link is on its way. It works for 1
            hour.
          </>
        }
        footer={footer}
      >
        <Button variant="secondary" size="lg" block onClick={() => setSentTo("")}>
          Use a different email
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Reset your password" subtitle="Enter your account's email and we'll send you a link to choose a new password." footer={footer}>
      <form onSubmit={handleSubmit} className="tw:space-y-5">
        {error && <Alert tone="error">{error}</Alert>}
        <Field
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          inputMode="email"
          required
        />
        <Button type="submit" size="lg" block loading={loading}>
          Send reset link
        </Button>
      </form>
    </AuthShell>
  );
};

export default ForgotPassword;

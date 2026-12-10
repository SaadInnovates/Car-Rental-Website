import { useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../api";
import { AuthContext } from "../context/AuthContext";
import AuthShell from "./AuthShell";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Field from "./ui/Field";
import { textLink } from "./ui/styles";

/**
 * /verify-email?token=… verifies the link from the sign-up email (and signs the user in).
 * Without a token, or when the link failed, it offers to send a new one.
 */
const VerifyEmailPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);
  const token = new URLSearchParams(location.search).get("token");

  // verifying → verified | failed ; no token → resend
  const [state, setState] = useState(token ? "verifying" : "resend");
  const [failure, setFailure] = useState("");
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const started = useRef(false); // tokens are single-use: don't verify twice in StrictMode

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    authApi
      .verifyEmail(token)
      .then(({ user }) => {
        login(user); // the link proves the email, so the server signed them straight in
        setState("verified");
        setTimeout(() => navigate("/", { replace: true }), 1500);
      })
      .catch((err) => {
        setFailure(err.message);
        setState("resend");
      });
  }, [token, navigate, login]);

  const resend = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await authApi.resendVerification(email);
      setSentTo(email.trim());
    } catch (err) {
      setError(err.message || "Couldn't send the email. Try again in a minute.");
    } finally {
      setLoading(false);
    }
  };

  if (state === "verifying") {
    return (
      <AuthShell title="Verifying your email…" subtitle="This takes a second.">
        <div className="tw:h-1.5 tw:overflow-hidden tw:rounded-pill tw:bg-surface-alt" role="progressbar" aria-label="Verifying">
          <div className="tw:h-full tw:w-1/3 tw:animate-pulse tw:rounded-pill tw:bg-primary" />
        </div>
      </AuthShell>
    );
  }

  if (state === "verified") {
    return (
      <AuthShell title="You're verified" subtitle="Your account is ready. Taking you to the site…">
        <Button to="/" size="lg" block>
          Continue
        </Button>
      </AuthShell>
    );
  }

  if (sentTo) {
    return (
      <AuthShell
        title="Check your email"
        subtitle={
          <>
            If <strong className="tw:text-text">{sentTo}</strong> still needs verifying, a new link is on its way.
          </>
        }
      >
        <Button to="/login" variant="secondary" size="lg" block>
          Back to sign in
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={failure ? "That link didn't work" : "Verify your email"}
      subtitle="Enter your email and we'll send you a new verification link."
      footer={
        <>
          Already verified?{" "}
          <Link to="/login" className={textLink}>
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={resend} className="tw:space-y-5">
        {failure && <Alert tone="error">{failure}</Alert>}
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
          Send new link
        </Button>
      </form>
    </AuthShell>
  );
};

export default VerifyEmailPage;

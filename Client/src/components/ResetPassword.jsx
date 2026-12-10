import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { authApi } from "../api";
import AuthShell from "./AuthShell";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Field from "./ui/Field";
import { textLink } from "./ui/styles";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const mismatch = confirm !== "" && confirm !== password;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return;
    setLoading(true);
    setError("");
    try {
      await authApi.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthShell title="This link is incomplete" subtitle="Open the reset link from your email again, or ask for a new one.">
        <Button to="/forgot-password" size="lg" block>
          Get a new link
        </Button>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell title="Password changed" subtitle="You can sign in with your new password now.">
        <Button to="/login" size="lg" block>
          Sign in
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Choose a new password"
      footer={
        <>
          Link expired?{" "}
          <Link to="/forgot-password" className={textLink}>
            Get a new one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="tw:space-y-5">
        {error && <Alert tone="error">{error}</Alert>}
        <Field
          label="New password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={128}
          hint="At least 8 characters."
        />
        <Field
          label="Confirm new password"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          required
          error={mismatch ? "The passwords don't match." : undefined}
        />
        <Button type="submit" size="lg" block loading={loading} disabled={mismatch}>
          Save new password
        </Button>
      </form>
    </AuthShell>
  );
};

export default ResetPassword;

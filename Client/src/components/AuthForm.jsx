import { useContext, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../api";
import { AuthContext } from "../context/AuthContext";
import AuthShell from "./AuthShell";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Field from "./ui/Field";
import { textLink } from "./ui/styles";

/** /login and /signup. Keyed by path in the parent route, so switching resets the form. */
const AuthForm = () => {
  const location = useLocation();
  const isLogin = location.pathname === "/login";
  return <AuthFormInner key={location.pathname} isLogin={isLogin} />;
};

function AuthFormInner({ isLogin }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState(null); // { message, code, field }
  const [sentTo, setSentTo] = useState(""); // sign-up done: the address we emailed
  const [loading, setLoading] = useState(false);

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  const fieldError = (name) => (error?.field === name ? error.message : undefined);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isLogin) {
        const { user } = await authApi.login({ email: form.email, password: form.password });
        login(user);
        navigate(location.state?.from || "/", { replace: true });
      } else {
        await authApi.register(form);
        setSentTo(form.email.trim());
      }
    } catch (err) {
      // Validation errors come back as details: [{ field: "body.email", message }].
      const detail = Array.isArray(err.details) ? err.details[0] : null;
      const field = detail?.field?.split(".").pop() ?? (err.code === "EMAIL_TAKEN" ? "email" : null);
      setError({ message: detail?.message || err.message, code: err.code, field });
    } finally {
      setLoading(false);
    }
  };

  if (sentTo) {
    return (
      <AuthShell
        title="Check your email"
        subtitle={
          <>
            We sent a verification link to <strong className="tw:text-text">{sentTo}</strong>. Open it to finish creating your
            account.
          </>
        }
        footer={
          <>
            No email after a few minutes?{" "}
            <Link to="/verify-email" className={textLink}>
              Send it again
            </Link>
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
      title={isLogin ? "Welcome back" : "Create your account"}
      subtitle={isLogin ? "Sign in to book cars and manage your trips." : "Book cars from local hosts, or list your own."}
      footer={
        isLogin ? (
          <>
            New to AutoInnovates?{" "}
            <Link to="/signup" state={location.state} className={textLink}>
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link to="/login" state={location.state} className={textLink}>
              Sign in
            </Link>
          </>
        )
      }
    >
      <form onSubmit={handleSubmit} className="tw:space-y-5" noValidate={false}>
        {error && !error.field && (
          <Alert tone="error">
            {error.code === "EMAIL_NOT_VERIFIED" ? (
              <>
                Verify your email to sign in. The link is in the email we sent when you signed up.{" "}
                <Link to="/verify-email" className={textLink}>
                  Send a new link
                </Link>
              </>
            ) : (
              error.message
            )}
          </Alert>
        )}

        {!isLogin && (
          <Field
            label="Full name"
            name="name"
            value={form.name}
            onChange={set}
            autoComplete="name"
            required
            minLength={2}
            maxLength={100}
            error={fieldError("name")}
          />
        )}
        <Field
          label="Email"
          type="email"
          name="email"
          value={form.email}
          onChange={set}
          autoComplete="email"
          inputMode="email"
          required
          error={fieldError("email")}
        />
        <div>
          <Field
            label="Password"
            type="password"
            name="password"
            value={form.password}
            onChange={set}
            autoComplete={isLogin ? "current-password" : "new-password"}
            required
            minLength={isLogin ? undefined : 8}
            maxLength={128}
            hint={isLogin ? undefined : "At least 8 characters."}
            error={fieldError("password")}
          />
          {isLogin && (
            <div className="tw:mt-2 tw:text-right">
              <Link to="/forgot-password" className={`${textLink} tw:text-sm`}>
                Forgot password?
              </Link>
            </div>
          )}
        </div>

        <Button type="submit" size="lg" block loading={loading}>
          {isLogin ? "Sign in" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}

export default AuthForm;

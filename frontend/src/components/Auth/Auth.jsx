import { useState } from "react";
import { useGoogleLogin } from "@react-oauth/google";
import { Mail } from "lucide-react";

export default function Auth({ onLogin }) {
  const [error, setError] = useState("");
  const login = useGoogleLogin({
    scope: "openid email profile https://www.googleapis.com/auth/gmail.readonly",
    onSuccess: ({ access_token: token, expires_in: seconds }) => {
      localStorage.setItem("gmail_access_token", token);
      localStorage.setItem("gmail_token_expires_at", String(Date.now() + Number(seconds) * 1000));
      onLogin();
    },
    onError: () => setError("Google sign-in didn’t finish. Please try again."),
    onNonOAuthError: () => setError("The sign-in window closed. Please try again."),
  });
  return (
    <main className="auth-paper">
      <section className="paper-work space-y-4">
        <div className="stamp-icon"><Mail size={22} /></div>
        <h1>MailLens</h1>
        <p className="ink-muted">Summarize, search, and work through your Gmail in one notebook.</p>
        <button type="button" className="paper-button" onClick={() => {
          setError("");
          login();
        }}>Sign in with Google</button>
        {error && <p className="ink-error text-sm" role="alert">{error}</p>}
      </section>
    </main>
  );
}

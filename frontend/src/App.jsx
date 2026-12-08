import { useState } from "react";
import Dashboard from "./pages/Dashboard";
import Auth from "./components/Auth/Auth";

export default function App() {
  const [loggedIn, setLoggedIn] = useState(() =>
    Boolean(localStorage.getItem("gmail_access_token"))
    && Number(localStorage.getItem("gmail_token_expires_at")) > Date.now());

  function logout() {
    localStorage.removeItem("gmail_access_token");
    localStorage.removeItem("gmail_token_expires_at");
    window.location.reload();
  }

  return loggedIn ? <Dashboard onLogout={logout} /> : <Auth onLogin={() => setLoggedIn(true)} />;
}

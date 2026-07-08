import { useEffect, useState } from "react";

import Dashboard from "./pages/Dashboard";
import LoadingScreen from "./components/LoadingScreen/LoadingScreen";
import Auth from "./components/Auth/Auth";

function App() {
  const [loading, setLoading] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return <LoadingScreen />;
  }

  if (!loggedIn) {
    return <Auth onLogin={() => setLoggedIn(true)} />;
  }

  return <Dashboard />;
}

export default App;
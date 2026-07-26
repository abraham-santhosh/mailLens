import { useEffect, useState } from "react";
import { fetchSidebar } from "../services/api";

export default function useSidebar() {
  const [counts, setCounts] = useState({
    inbox: 0,
    archive: null,
    starred: 0,
    important: 0,
    sent: null,
    drafts: 0,
    spam: 0,
    trash: null,
    unread: 0,
  });

  const [loading, setLoading] = useState(true);

  async function loadSidebar() {
    try {
      const data = await fetchSidebar();
      setCounts(data);
    } catch (err) {
      console.error("Sidebar Error:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSidebar();
  }, []);

  return {
    counts,
    loading,
    reloadSidebar: loadSidebar,
  };
}
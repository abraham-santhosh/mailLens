import { useEffect, useState } from "react";
import { useMail } from "../context/MailContext";
import useDebounce from "./useDebounce";
import { fetchEmails } from "../services/api";

export default function useEmails() {
  const [emails, setEmails] = useState([]);
  const [nextPageToken, setNextPageToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const { currentLabel, currentCategory, searchQuery } = useMail();
  const debouncedSearch = useDebounce(searchQuery, 400);

  async function loadEmails(pageToken = null) {
    if (loading) return;

    if (!pageToken) {
      setEmails([]);
      setNextPageToken(null);
      setHasMore(true);
    }

    setLoading(true);

    try {
         const params = {
  maxResults: "20",
};

if (debouncedSearch) {
  params.q = debouncedSearch;
}

if (pageToken) {
  params.pageToken = pageToken;
}

// Category filter only when selected AND in INBOX
if (currentCategory && currentLabel === "INBOX") {
  params.labelIds = currentLabel;
  params.category = currentCategory;
} else {
  // Archive is handled by backend translation, just pass it as labelIds
  params.labelIds = currentLabel;
}

      const data = await fetchEmails(params);

      if (!data.emails || data.emails.length === 0) {
        setHasMore(false);
        return;
      }

      setEmails((prev) => (pageToken ? [...prev, ...data.emails] : data.emails));
      setNextPageToken(data.nextPageToken);
      setHasMore(Boolean(data.nextPageToken));
    } catch (err) {
      console.error("Failed to load emails:", err);
    } finally {
      setLoading(false);
    }
  }

  async function toggleEmailStar(id) {
    const currentEmail = emails.find((e) => e.id === id);
    if (!currentEmail) return;

    setEmails((prev) =>
      prev.map((email) => (email.id === id ? { ...email, starred: !email.starred } : email))
    );

    try {
      // TODO: Implement backend endpoint for starring
      console.log("Toggle star:", id, !currentEmail.starred);
    } catch (err) {
      console.error(err);
      setEmails((prev) =>
        prev.map((email) => (email.id === id ? { ...email, starred: currentEmail.starred } : email))
      );
    }
  }

  useEffect(() => {
    let isMounted = true;
    
    const load = async () => {
      if (isMounted) {
        await loadEmails();
      }
    };
    
    load();
    
    return () => {
      isMounted = false;
    };
  }, [currentLabel, currentCategory, debouncedSearch]);

  return {
    emails,
    loading,
    hasMore,
    loadMore: () => {
      if (nextPageToken) loadEmails(nextPageToken);
    },
    toggleEmailStar,
  };
}

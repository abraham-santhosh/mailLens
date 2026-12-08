import { useCallback, useEffect, useRef, useState } from "react";
import { useMail } from "../context/MailContext";
import { fetchEmails } from "../services/api";

export default function useEmails() {
  const [page, setPage] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const request = useRef(null);
  const { currentLabel, currentCategory, searchQuery } = useMail();
  const category = currentLabel === "INBOX" ? currentCategory : null;
  const mailbox = JSON.stringify([currentLabel, category, searchQuery]);

  const loadEmails = useCallback((pageToken, controller) => {
    return fetchEmails({
      maxResults: 20,
      labelIds: currentLabel,
      category,
      q: searchQuery,
      pageToken,
    }, controller.signal).then(data => {
      if (controller.signal.aborted) return;

      setPage(previous => {
        if (!pageToken || previous?.mailbox !== mailbox) return { mailbox, ...data };
        const seen = new Set(previous.emails.map(email => email.id));
        return {
          mailbox,
          emails: [...previous.emails, ...data.emails.filter(email => !seen.has(email.id))],
          nextPageToken: data.nextPageToken,
        };
      });
    }).catch(error => {
      if (controller.signal.aborted) return;
      console.error("Failed to load emails:", error.message);
      if (!pageToken) setPage({ mailbox, emails: [], nextPageToken: null });
    }).finally(() => {
      if (request.current === controller) {
        request.current = null;
        if (pageToken) setLoadingMore(false);
      }
    });
  }, [category, currentLabel, mailbox, searchQuery]);

  useEffect(() => {
    const controller = new AbortController();
    request.current = controller;
    void loadEmails(null, controller);
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [loadEmails]);

  const currentPage = page?.mailbox === mailbox ? page : null;

  async function loadMore() {
    if (!currentPage?.nextPageToken || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoadingMore(true);
    await loadEmails(currentPage.nextPageToken, controller);
    if (controller.signal.aborted) setLoadingMore(false);
  }

  function toggleEmailStar(id) {
    setPage(previous => previous ? {
      ...previous,
      emails: previous.emails.map(email => email.id === id ? { ...email, starred: !email.starred } : email),
    } : null);
  }

  return {
    emails: currentPage?.emails || [],
    loading: !currentPage || loadingMore,
    loadingInitial: !currentPage,
    loadingMore,
    hasMore: Boolean(currentPage?.nextPageToken),
    loadMore,
    toggleEmailStar,
  };
}

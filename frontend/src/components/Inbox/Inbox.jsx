import { useEffect, useRef } from "react";
import EmailCard from "../EmailCard/EmailCard";
import { InboxSkeleton } from "../LoadingSkeleton/LoadingSkeleton";

export default function Inbox({
  emails,
  loading,
  loadingInitial,
  loadingMore,
  hasMore,
  loadMore,
  onEmailClick,
  onToggleStar,
  searchQuery,
}) {
  const loaderRef = useRef(null);


  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const target = entries[0];

        if (target.isIntersecting && hasMore && !loadingMore) {
          loadMore();
        }
      },
      {
        root: null,
        rootMargin: "300px",
        threshold: 0,
      }
    );

    if (loaderRef.current) {
      observer.observe(loaderRef.current);
    }

    return () => observer.disconnect();
  }, [loadingMore, hasMore, loadMore]);

  return (
    <div className="mail-list">
      <div>
        {loadingInitial && emails.length === 0 ? (
          <InboxSkeleton />
        ) : emails.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-full bg-paper-note flex items-center justify-center mb-4">
              <svg className="w-8 h-8 ink-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold  mb-2">No emails found</h3>
            <p className="ink-muted max-w-md">
              {searchQuery ? 'Your search did not match any emails. Try different keywords.' : 'This mailbox is empty. Emails you receive will appear here.'}
            </p>
          </div>
        ) : (
          emails.map((email) => (
            <EmailCard
              key={email.id}
              email={email}
              onClick={() => onEmailClick(email.gmailId || email.id)}
              onToggleStar={onToggleStar}
            />
          ))
        )}

        <div
          ref={loaderRef}
          className="flex justify-center py-8 ink-muted"
        >
          {loading
            ? "Loading more emails..."
            : !hasMore
            ? "End of this mailbox"
            : ""}
        </div>
      </div>
    </div>
  );
}
import { useEffect, useRef } from "react";
import EmailCard from "../EmailCard/EmailCard";

export default function Inbox({
  emails,
  loading,
  hasMore,
  loadMore,
  onEmailClick,
  onToggleStar,
}) {
  const loaderRef = useRef(null);

  // 🔍 Debug: Check the structure of the email object
  useEffect(() => {
    if (emails.length > 0) {
      console.log("📧 First Email Object:", emails[0]);
    }
  }, [emails]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const target = entries[0];

        if (target.isIntersecting && hasMore && !loading) {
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
  }, [loading, hasMore, loadMore]);

  return (
    <div className="px-8 py-6">
      <div className="space-y-5">
        {emails.map((email) => (
          <EmailCard
            key={email.id}
            email={email}
            onClick={() => {
              console.log("🖱️ Clicked Email:", email);

              // Prefer Gmail ID if available
              onEmailClick(email.gmailId || email.id);
            }}
            onToggleStar={onToggleStar}
          />
        ))}

        <div
          ref={loaderRef}
          className="flex justify-center py-8 text-zinc-500"
        >
          {loading
            ? "Loading more emails..."
            : !hasMore
            ? "You've reached the end 🎉"
            : ""}
        </div>
      </div>
    </div>
  );
}
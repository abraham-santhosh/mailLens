import {
  getHtmlBody,
  getPlainTextBody,
  decodeBase64,
} from "../../services/gmail";

import { useMail } from "../../context/MailContext";

export default function EmailViewer({ email }) {
  const {
    setOpenedEmail,
    setSelectedEmailId,
  } = useMail();

  if (!email) return null;

  // Handle both backend format (flat properties) and Gmail API format (nested payload)
  const headers = email.payload?.headers || [];
  const getHeader = (name) =>
    headers.find((h) => h.name === name)?.value || email[name] || "";

  const payload = email.payload || email;
  const html = decodeBase64(getHtmlBody(payload));
  const plainText = decodeBase64(getPlainTextBody(payload));

  return (
    <div className="flex-1 overflow-y-auto bg-[#07090D]">

      {/* Header */}
      <div className="flex items-center gap-4 border-b border-zinc-800 px-8 py-5">

        <button
          onClick={() => {
            setOpenedEmail(null);
            setSelectedEmailId(null);
          }}
          className="rounded-xl bg-zinc-800 px-4 py-2 transition hover:bg-zinc-700"
        >
          ← Back
        </button>

        <h1 className="text-2xl font-bold text-white">
          {getHeader("Subject")}
        </h1>

      </div>

      {/* Email Details */}
      <div className="px-12 py-8">

        <div className="mb-8">

          <h2 className="text-lg font-semibold text-white">
            {email.from || getHeader("From")}
          </h2>

          <p className="mt-2 text-sm text-zinc-500">
            {email.date || getHeader("Date")}
          </p>

        </div>

        {/* Email Body */}
        <div className="mt-8 border-t border-zinc-800 pt-8 flex justify-center">

          <div className="w-full max-w-4xl">

            {html ? (
              <div
                className="prose prose-invert max-w-none"
                dangerouslySetInnerHTML={{
                  __html: html,
                }}
              />
            ) : (
              <pre className="whitespace-pre-wrap text-zinc-300">
                {plainText || email.snippet}
              </pre>
            )}

          </div>

        </div>

      </div>

    </div>
  );
}
import { useState } from 'react';
import DOMPurify from 'dompurify';
import {
  ArrowLeft,
  AlertCircle,
  Download,
  FileText,
} from "lucide-react";

import { useMail } from "../../context/MailContext";
import { getAttachment } from "../../services/gmail";
import EmailAI from "./EmailAI";
import { decodeHTMLEntities } from "../../utils/textUtils";

// Attachment item component for individual attachment display and download
function AttachmentItem({ attachment, messageId }) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleOpenAttachment = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const blob = await getAttachment(messageId, attachment.attachmentId, attachment.filename);

      // Create object URL for the blob
      const url = URL.createObjectURL(blob);

      // Open in new tab
      window.open(url, '_blank');

      // Clean up object URL after a delay
      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 10000);

    } catch (err) {
      console.error('Failed to open attachment:', err);
      setError('Failed to open attachment. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadAttachment = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const blob = await getAttachment(messageId, attachment.attachmentId, attachment.filename);

      // Create download link
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = attachment.filename || 'attachment.bin';


      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      // Clean up object URL
      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 10000);

    } catch (err) {
      console.error('Failed to download attachment:', err);
      setError('Failed to download attachment. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Get file icon based on MIME type
  const getFileIcon = () => {
    if (attachment.mimeType.includes('pdf')) {
      return '📄';
    }
    if (attachment.mimeType.includes('image')) {
      return '🖼️';
    }
    if (attachment.mimeType.includes('word') || attachment.mimeType.includes('msword')) {
      return '📝';
    }
    if (attachment.mimeType.includes('excel') || attachment.mimeType.includes('spreadsheet')) {
      return '📊';
    }
    if (attachment.mimeType.includes('powerpoint') || attachment.mimeType.includes('presentation')) {
      return '📈';
    }
    if (attachment.mimeType.includes('zip') || attachment.mimeType.includes('compressed')) {
      return '🗄️';
    }
    if (attachment.mimeType.includes('text')) {
      return '📄';
    }
    return '📎';
  };

  // Format file size
  const formatSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="flex items-center justify-between p-3 rounded-lg border border-zinc-800 bg-paper-note transition-colors">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <span className="text-xl">{getFileIcon()}</span>
        <div className="min-w-0">
          <div className="text-sm font-medium text-white truncate" title={attachment.filename}>
            {attachment.filename || 'attachment.bin'}
          </div>
          <div className="text-xs text-zinc-500">
            {formatSize(attachment.size)} • {attachment.mimeType || 'application/octet-stream'}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 ml-4">
        {error && (
          <span className="text-xs text-red-400 mr-2" title={error}>⚠️</span>
        )}
        <button
          onClick={handleOpenAttachment}
          disabled={isLoading}
          className="p-1.5 rounded-md hover:bg-zinc-800 transition-colors disabled:opacity-50"
          title="Open attachment"
        >
          <FileText size={16} className="text-zinc-400" />
        </button>
        <button
          onClick={handleDownloadAttachment}
          disabled={isLoading}
          className="p-1.5 rounded-md hover:bg-zinc-800 transition-colors disabled:opacity-50"
          title="Download attachment"
        >
          <Download size={16} className="text-zinc-400" />
        </button>
        {isLoading && (
          <span className="text-xs text-zinc-500">Loading...</span>
        )}
      </div>
    </div>
  );
}

export default function EmailViewer({ email }) {
  const {
    setOpenedEmail,
    setSelectedEmailId,
  } = useMail();

  // Format date
  const formatDate = (dateString) => {
    try {
      const dateObj = new Date(dateString);
      if (isNaN(dateObj.getTime())) throw new Error('Invalid date');

      return dateObj.toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return dateString || 'Unknown date';
    }
  };

  if (!email) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-zinc-500">Email not available</p>
      </div>
    );
  }

  // Determine body content priority
  let bodyContent = email.body.html || email.body.text || email.snippet || '';
  const isHtml = !!email.body.html;

  return (
    <div className="flex-1 overflow-y-auto ">
      {/* Header */}
      <div className="flex items-center gap-4 border-b border-zinc-800 px-8 py-5">
        <button
          onClick={() => {
            setOpenedEmail(null);
            setSelectedEmailId(null);
          }}
          className="paper-button"
        >
          <ArrowLeft size={18} />
          Back
        </button>
        <h1 className="text-2xl font-bold text-white">
          {decodeHTMLEntities(email.subject || '(No Subject)')}
        </h1>
      </div>

      {/* Email Details */}
      <div className="px-12 py-8">
        {/* Sender */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white">
            {decodeHTMLEntities(email.from.name || 'Unknown Sender')}
          </h2>
          <p className="text-sm text-zinc-400">
            {decodeHTMLEntities(email.from.email || '')}
          </p>
        </div>

        {/* Recipients */}
        <div className="mb-6 space-y-1">
          {email.to.length > 0 && (
            <div className="flex items-start gap-2">
              <span className="text-zinc-500 w-16">To:</span>
              <span className="text-zinc-300 flex-1">
                {email.to.map((recipient, index) => (
                  <span key={index}>
                    {recipient.name || recipient.email}
                    {index < email.to.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </span>
            </div>
          )}
          {email.cc.length > 0 && (
            <div className="flex items-start gap-2">
              <span className="text-zinc-500 w-16">Cc:</span>
              <span className="text-zinc-300 flex-1">
                {email.cc.map((recipient, index) => (
                  <span key={index}>
                    {recipient.name || recipient.email}
                    {index < email.cc.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </span>
            </div>
          )}
          {email.bcc.length > 0 && (
            <div className="flex items-start gap-2">
              <span className="text-zinc-500 w-16">Bcc:</span>
              <span className="text-zinc-300 flex-1">
                {email.bcc.map((recipient, index) => (
                  <span key={index}>
                    {recipient.name || recipient.email}
                    {index < email.bcc.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </span>
            </div>
          )}
        </div>

        {/* Date */}
        <div className="mb-8">
          <p className="text-sm text-zinc-500">
            {formatDate(email.date)}
          </p>
        </div>

        {email.id && <EmailAI key={email.id} email={email} />}

        {/* Attachments */}
        {email.attachments.length > 0 ? (
          <div className="mb-6">
            <h3 className="text-sm font-medium text-zinc-300 mb-3">Attachments ({email.attachments.length})</h3>
            <div className="space-y-3">
              {email.attachments.map((attachment, index) => (
                <AttachmentItem
                  key={index}
                  attachment={attachment}
                  messageId={email.id}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="mb-6 text-center py-4">
            <p className="text-sm text-zinc-500">No attachments</p>
          </div>
        )}

        {/* Email Body */}
        <div className="mt-8 border-t border-zinc-800 pt-8 flex justify-center">
          <div className="w-full max-w-4xl">
            {isHtml ? (
              <div
                className="prose prose-invert max-w-none"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(bodyContent),
                }}
              />
            ) : (
              <pre className="whitespace-pre-wrap text-zinc-300">
                {bodyContent}
              </pre>
            )}
          </div>
        </div>

        {/* Empty email fallback */}
        {!bodyContent && (
          <div className="mt-8 text-center py-12">
            <AlertCircle className="mx-auto text-zinc-600 mb-4" size={48} />
            <p className="text-zinc-500">This email has no content</p>
          </div>
        )}

      </div>
    </div>
  );
}
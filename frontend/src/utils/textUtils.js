/**
 * Decodes HTML entities in text
 * @param {string} text - Text containing HTML entities
 * @returns {string} - Decoded text
 */
export function decodeHTMLEntities(text) {
  if (!text || typeof text !== 'string') {
    return text;
  }

  // Create a temporary textarea element to decode entities
  const textarea = document.createElement('textarea');
  textarea.innerHTML = text;
  return textarea.value;
}

/**
 * Extracts sender initials from sender name/email
 * @param {string} senderName - Sender name
 * @param {string} senderEmail - Sender email
 * @returns {string} - Initials (1-2 characters)
 */
export function getSenderInitials(senderName, senderEmail) {
  // Try to extract initials from name first
  if (senderName && typeof senderName === 'string') {
    const name = senderName.trim();
    if (name.length > 0) {
      // Get first letters of each word
      const words = name.split(/\s+/);
      if (words.length >= 2) {
        return words[0][0] + words[1][0];
      }
      return words[0][0];
    }
  }

  // Fallback to email if name is not available
  if (senderEmail && typeof senderEmail === 'string') {
    const email = senderEmail.trim();
    if (email.length >= 2) {
      return email[0] + email[1];
    }
    return email[0];
  }

  return '?';
}

/**
 * Gets fallback logo URL for sender domain
 * @param {string} senderEmail - Sender email address
 * @returns {string} - Logo URL
 */
export function getSenderLogoFallback(senderEmail) {
  if (!senderEmail || typeof senderEmail !== 'string') {
    return 'https://ui-avatars.com/api/?name=?&background=1F2937&color=ffffff';
  }

  const domain = senderEmail.split('@')[1];
  if (!domain) {
    return 'https://ui-avatars.com/api/?name=?&background=1F2937&color=ffffff';
  }

  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
}
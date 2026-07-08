import prisma from "../prisma/prisma.js";

// Simple keyword-based categorization
export function categorizeEmail(subject, snippet) {
  const text = `${subject} ${snippet}`.toLowerCase();
  
  const categories = {
    "CATEGORY_PROMOTIONS": ["sale", "discount", "offer", "promo", "deal", "shop", "buy now"],
    "CATEGORY_SOCIAL": ["facebook", "twitter", "linkedin", "instagram", "follow", "notification"],
    "CATEGORY_UPDATES": ["notification", "alert", "update", "security", "account"],
    "CATEGORY_FORUMS": ["forum", "discussion", "reply", "comment", "thread"],
  };

  for (const [category, keywords] of Object.entries(categories)) {
    if (keywords.some(keyword => text.includes(keyword))) {
      return category;
    }
  }

  return "CATEGORY_PERSONAL";
}

// Generate AI summary
export function generateSummary(subject, snippet) {
  if (!snippet || snippet.length === 0) {
    return subject || "No content available";
  }
  
  const maxLength = 150;
  if (snippet.length <= maxLength) {
    return snippet;
  }
  
  return snippet.substring(0, maxLength).trim() + "...";
}

// Calculate priority score (0-100)
export function calculatePriority(email) {
  let score = 50;
  
  const text = `${email.subject} ${email.snippet}`.toLowerCase();
  
  // High priority keywords
  const highPriority = ["urgent", "important", "asap", "deadline", "action required", "immediate"];
  if (highPriority.some(keyword => text.includes(keyword))) {
    score += 30;
  }
  
  // Medium priority keywords
  const mediumPriority = ["meeting", "review", "approval", "request", "please"];
  if (mediumPriority.some(keyword => text.includes(keyword))) {
    score += 15;
  }
  
  // Unread emails get higher priority
  if (email.unread) {
    score += 10;
  }
  
  // Starred emails
  if (email.starred) {
    score += 5;
  }
  
  return Math.min(100, Math.max(0, score));
}

// Extract action items
export function extractActionItems(subject, snippet) {
  const actionKeywords = ["please", "need", "required", "action", "review", "approve", "complete", "submit"];
  const text = `${subject} ${snippet}`.toLowerCase();
  
  if (actionKeywords.some(keyword => text.includes(keyword))) {
    return {
      hasAction: true,
      actionText: snippet.substring(0, 100) + "...",
    };
  }
  
  return { hasAction: false, actionText: null };
}

// Detect deadlines
export function detectDeadline(subject, snippet) {
  const deadlinePatterns = [
    /by\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i,
    /deadline[:\s]+(\w+)/i,
    /due\s+(date|by|on)[:\s]+(\w+)/i,
    /by\s+(\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{2,4})?)/i,
  ];
  
  const text = `${subject} ${snippet}`;
  
  for (const pattern of deadlinePatterns) {
    const match = text.match(pattern);
    if (match) {
      return {
        hasDeadline: true,
        deadlineText: match[0],
      };
    }
  }
  
  return { hasDeadline: false, deadlineText: null };
}

// Detect meetings
export function detectMeeting(subject, snippet) {
  const meetingKeywords = ["meeting", "call", "conference", "zoom", "teams", "calendar", "invite"];
  const text = `${subject} ${snippet}`.toLowerCase();
  
  const hasMeeting = meetingKeywords.some(keyword => text.includes(keyword));
  
  // Extract time if present
  const timePattern = /(\d{1,2}:\d{2}\s*(?:am|pm)?)/i;
  const timeMatch = text.match(timePattern);
  
  return {
    hasMeeting,
    time: timeMatch ? timeMatch[1] : null,
  };
}

// Generate smart reply suggestions
export function generateSmartReplies(subject, snippet) {
  const replies = [];
  const text = `${subject} ${snippet}`.toLowerCase();
  
  if (text.includes("meeting")) {
    replies.push("Sure, I'll be there.", "Can we reschedule?", "Please send the details.");
  } else if (text.includes("request")) {
    replies.push("I'll look into it.", "Thanks for reaching out.", "Let me check and get back to you.");
  } else if (text.includes("thank")) {
    replies.push("You're welcome!", "Happy to help.", "Anytime!");
  } else {
    replies.push("Thanks for the update.", "Got it, thanks!", "I'll review and respond soon.");
  }
  
  return replies.slice(0, 3);
}

// Process email with AI
export async function processEmailWithAI(email) {
  const category = categorizeEmail(email.subject, email.snippet);
  const summary = generateSummary(email.subject, email.snippet);
  const priority = calculatePriority(email);
  const actionItems = extractActionItems(email.subject, email.snippet);
  const deadline = detectDeadline(email.subject, email.snippet);
  const meeting = detectMeeting(email.subject, email.snippet);
  const smartReplies = generateSmartReplies(email.subject, email.snippet);
  
  return {
    category,
    summary,
    priority,
    actionItems,
    deadline,
    meeting,
    smartReplies,
  };
}
import { createContext, useContext, useState } from "react";

const MailContext = createContext();

export function MailProvider({ children }) {
  // Sidebar
  const [currentLabel, setCurrentLabel] = useState("INBOX");

  // Gmail Categories
 const [currentCategory, setCurrentCategory] = useState(null);

  // Search
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Selected Email
  const [selectedEmailId, setSelectedEmailId] = useState(null);

  // Full Opened Email
  const [openedEmail, setOpenedEmail] = useState(null);

  // AI Panel
  const [showAI, setShowAI] = useState(false);

  // Compose Window
  const [composeOpen, setComposeOpen] = useState(false);

  const value = {
    currentLabel,
    setCurrentLabel,

    currentCategory,
    setCurrentCategory,

    searchInput,
    setSearchInput,
    searchQuery,
    setSearchQuery,

    selectedEmailId,
    setSelectedEmailId,

    openedEmail,
    setOpenedEmail,

    showAI,
    setShowAI,

    composeOpen,
    setComposeOpen,
  };

  return (
    <MailContext.Provider value={value}>
      {children}
    </MailContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMail() {
  return useContext(MailContext);
}
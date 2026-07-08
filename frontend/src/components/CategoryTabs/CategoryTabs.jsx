import {
  Inbox,
  Tag,
  Users,
  Clock3,
  MessageSquare,
} from "lucide-react";

import { useMail } from "../../context/MailContext";

const tabs = [
  {
    icon: Inbox,
    title: "All",
    gmailCategory: null,
  },
  {
    icon: Inbox,
    title: "Primary",
    gmailCategory: "CATEGORY_PERSONAL",
  },
  {
    icon: Tag,
    title: "Promotions",
    gmailCategory: "CATEGORY_PROMOTIONS",
  },
  {
    icon: Users,
    title: "Social",
    gmailCategory: "CATEGORY_SOCIAL",
  },
  {
    icon: Clock3,
    title: "Updates",
    gmailCategory: "CATEGORY_UPDATES",
  },
  {
    icon: MessageSquare,
    title: "Forums",
    gmailCategory: "CATEGORY_FORUMS",
  },
];

export default function CategoryTabs() {
  const {
    currentLabel,
    currentCategory,
    setCurrentCategory,
  } = useMail();

  const inboxSelected = currentLabel === "INBOX";

  return (
    <div className="px-8 pt-6">
      <div className="flex w-full gap-4">
        {tabs.map((tab) => {
          const isActive =
            inboxSelected &&
            currentCategory === tab.gmailCategory;

          return (
            <button
              key={tab.title}
              disabled={!inboxSelected}
              onClick={() => setCurrentCategory(tab.gmailCategory)}
              className={`
                flex items-center justify-between
                min-w-[180px]
                px-5
                py-4
                rounded-2xl
                border
                transition-all
                duration-300

                ${
                  isActive
                    ? "border-blue-500/50 bg-blue-500/10"
                    : "border-zinc-800 bg-[#0C0F14]"
                }

                ${
                  inboxSelected
                    ? "hover:border-zinc-600 hover:bg-zinc-900"
                    : "opacity-50 cursor-not-allowed"
                }
              `}
            >
              <div className="flex items-center gap-3">
                <tab.icon
                  size={18}
                  className={
                    isActive
                      ? "text-blue-400"
                      : "text-zinc-400"
                  }
                />

                <span
                  className={
                    isActive
                      ? "text-white font-medium"
                      : "text-zinc-300"
                  }
                >
                  {tab.title}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
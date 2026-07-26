import { useMail } from "../../context/MailContext";
import {
  Mail,
  Pencil,
  Star,
  ShieldCheck,
  Send,
  FileText,
  AlertTriangle,
  Trash2,
  Sparkles,
  CalendarDays,
  Inbox,
  Paperclip,
  Newspaper,
  Briefcase,
  User,
  GraduationCap,
  Wallet,
  Plane,
  Settings,
  Moon,
  HelpCircle,
} from "lucide-react";

import useSidebar from "../../hooks/useSidebar";

const menu = [
  {
    icon: Inbox,
    label: "Inbox",
    gmailLabel: "INBOX",
    key: "inbox",
  },
  {
    icon: Inbox,
    label: "Archive",
    gmailLabel: "ARCHIVE",
    key: "archive",
  },
  {
    icon: Star,
    label: "Starred",
    gmailLabel: "STARRED",
    key: "starred",
  },
  {
    icon: ShieldCheck,
    label: "Important",
    gmailLabel: "IMPORTANT",
    key: "important",
  },
  {
    icon: Send,
    label: "Sent",
    gmailLabel: "SENT",
    key: "sent",
  },
  {
    icon: FileText,
    label: "Drafts",
    gmailLabel: "DRAFT",
    key: "drafts",
  },
  {
    icon: AlertTriangle,
    label: "Spam",
    gmailLabel: "SPAM",
    key: "spam",
  },
  {
    icon: Trash2,
    label: "Trash",
    gmailLabel: "TRASH",
    key: "trash",
  },
];

const smartViews = [
  { icon: Sparkles, label: "AI Priority", badge: 8 },
  { icon: CalendarDays, label: "Today's Summary" },
  { icon: Mail, label: "Unread" },
  { icon: Paperclip, label: "Attachments" },
  { icon: Newspaper, label: "Newsletters" },
  { icon: Inbox, label: "Promotions" },
  { icon: User, label: "Social" },
];

const labels = [
  { icon: Briefcase, label: "Work", color: "bg-blue-500" },
  { icon: User, label: "Personal", color: "bg-pink-500" },
  { icon: GraduationCap, label: "College", color: "bg-yellow-500" },
  { icon: Wallet, label: "Finance", color: "bg-green-500" },
  { icon: Plane, label: "Travel", color: "bg-purple-500" },
];

export default function Sidebar() {
  const {
    currentLabel,
    setCurrentLabel,
    setCurrentCategory,
  } = useMail();

  // ✅ Hook must be inside component
  const { counts } = useSidebar();

  return (
    <aside className="w-[330px] h-screen bg-[#090B10] border-r border-zinc-800 flex flex-col overflow-y-auto">

      {/* Logo */}
      <div className="px-6 pt-6 pb-4">
        <div className="flex items-center gap-3">
          <Mail className="w-7 h-7 text-blue-400" />
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            MailLens
          </h1>
        </div>
      </div>

      {/* Compose */}
      <div className="px-4 mb-5">
        <button className="w-full rounded-2xl bg-white text-black py-3 font-medium flex justify-center items-center gap-2 hover:scale-[1.02] transition">
          <Pencil size={18} />
          Compose
        </button>
      </div>

      {/* Main Menu */}
      <div className="px-3 space-y-1">
        {menu.map((item) => {
          const isActive = currentLabel === item.gmailLabel;

          return (
            <button
              key={item.label}
              onClick={() => {
                setCurrentLabel(item.gmailLabel);
                setCurrentCategory(null);
              }}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition
                ${
                  isActive
                    ? "bg-blue-500/10 border border-blue-500/40"
                    : "hover:bg-zinc-900"
                }`}
            >
              <div className="flex items-center gap-3">
                <item.icon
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
                  {item.label}
                </span>
              </div>

              {/* Dynamic count - only show if > 0 */}
              {counts[item.key] > 0 && (
                <span
                  className={`text-sm ${
                    isActive
                      ? "text-blue-300"
                      : "text-zinc-400"
                  }`}
                >
                  {counts[item.key]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Smart Views */}
      <div className="px-5 mt-8">
        <p className="text-xs uppercase tracking-widest text-zinc-500 mb-4">
          Smart Views
        </p>

        <div className="space-y-2">
          {smartViews.map((item) => (
            <button
              key={item.label}
              className="w-full flex justify-between items-center rounded-xl px-3 py-2 hover:bg-zinc-900 transition"
            >
              <div className="flex items-center gap-3">
                <item.icon
                  size={17}
                  className="text-zinc-400"
                />

                <span className="text-zinc-200">
                  {item.label}
                </span>
              </div>

              {item.badge && (
                <div className="w-7 h-7 rounded-full bg-blue-500 text-xs flex items-center justify-center">
                  {item.badge}
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Labels */}
      <div className="px-5 mt-8">
        <p className="text-xs uppercase tracking-widest text-zinc-500 mb-4">
          Labels
        </p>

        <div className="space-y-3">
          {labels.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-3"
            >
              <div className={`w-3 h-3 rounded-full ${item.color}`} />

              <span className="text-zinc-300">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Storage */}
      <div className="mx-4 mb-5 rounded-2xl border border-zinc-800 p-4">
        <div className="flex justify-between text-sm text-zinc-300 mb-2">
          <span>Storage</span>
          <span>50%</span>
        </div>

        <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
          <div className="h-full w-1/2 bg-blue-500 rounded-full" />
        </div>

        <p className="mt-3 text-xs text-zinc-500">
          15.2 GB of 30 GB used
        </p>
      </div>

      {/* Bottom */}
      <div className="border-t border-zinc-800 p-4 flex justify-between">
        <button className="p-2 rounded-xl hover:bg-zinc-800/70 transition">
          <Settings className="text-zinc-400" />
        </button>

        <button className="p-2 rounded-xl hover:bg-zinc-800/70 transition">
          <HelpCircle className="text-zinc-400" />
        </button>

        <button className="p-2 rounded-xl hover:bg-zinc-800/70 transition">
          <Moon className="text-zinc-400" />
        </button>
      </div>
    </aside>
  );
}
import {
  Search,
  Sparkles,
  Bell,
  ChevronDown,
} from "lucide-react";

import { useMail } from "../../context/MailContext";
import { RefreshCcw } from "lucide-react";

export default function TopBar() {
  const {
    searchInput,
    setSearchInput,
    setSearchQuery,
    showAI,
    setShowAI,
  } = useMail();

  return (
    <header className="w-full border-b border-white/5 bg-[#07090D] px-10 py-6">
      <div className="flex items-center justify-between gap-6">
        {/* Search Bar */}
        <div className="flex-[0.65]">
          <div className="group flex items-center rounded-2xl border border-zinc-800 bg-zinc-950 px-5 py-3 transition-all duration-300 hover:border-zinc-700 focus-within:border-blue-500">

            <Search
              size={20}
              className="text-zinc-500 group-focus-within:text-blue-400"
            />

            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setSearchQuery(searchInput);
                }
              }}
              placeholder="Search emails, senders, keywords..."
              className="ml-4 flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 outline-none"
            />

            <div className="flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-400">
              <span>⌘</span>
              <span>K</span>
            </div>

          </div>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-5">

          {/* AI Button */}
          <button type="button" aria-expanded={showAI} onClick={() => setShowAI(!showAI)} className="group flex items-center gap-2 rounded-2xl border border-violet-500/40 bg-gradient-to-r from-violet-900/30 to-blue-900/20 px-5 py-3 text-sm font-medium text-white shadow-[0_0_35px_rgba(139,92,246,0.28)] transition-all duration-300 hover:scale-[1.02] hover:border-violet-300 hover:shadow-[0_0_45px_rgba(139,92,246,0.55)]">

            <Sparkles
              size={18}
              className="text-violet-300 transition group-hover:rotate-12"
            />

            {showAI ? "Close AI" : "Ask MailLens AI"}

          </button>

          {/* Notification */}
          <button
                 onClick={() => window.location.reload()}
                    className="rounded-xl p-2 text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
                >
            <RefreshCcw size={20} />
            </button>
          <button className="relative rounded-xl p-2 text-zinc-400 transition hover:bg-zinc-900 hover:text-white">

            <Bell size={22} />

            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-semibold text-white">
              3
            </span>

          </button>

          {/* User */}
          <button className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 px-2 py-2 transition hover:border-zinc-800/70 hover:bg-zinc-900">

            <img
              src="https://i.pravatar.cc/100?img=12"
              alt="User"
              className="h-11 w-11 rounded-full object-cover ring-2 ring-zinc-700 transition-all duration-300 hover:ring-violet-500"
            />

            <ChevronDown
              size={18}
              className="text-zinc-500"
            />

          </button>

        </div>
      </div>
    </header>
  );
}
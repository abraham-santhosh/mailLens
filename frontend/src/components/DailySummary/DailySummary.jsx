import {
  Sun,
  Mail,
  Star,
  Reply,
  Clock3,
} from "lucide-react";

export default function DailySummary({ digest }) {
  const stats = [
    {
      icon: Mail,
      label: "Emails Received",
      value: digest?.totalEmails || 0,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      icon: Reply,
      label: "Replied",
      value: digest?.unreadEmails || 0,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      icon: Star,
      label: "High Priority",
      value: digest?.highPriority || 0,
      color: "text-yellow-400",
      bg: "bg-yellow-500/10",
    },
    {
      icon: Clock3,
      label: "Action Items",
      value: digest?.actionItems || 0,
      color: "text-violet-400",
      bg: "bg-violet-500/10",
    },
  ];
  return (
    <div
      className="
        rounded-3xl
        border
        border-zinc-800
        bg-[#0C0F14]
        p-6
        transition-all
        duration-300
        hover:border-violet-500/20
        hover:shadow-lg
      "
    >
      {/* Header */}

      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/10">
          <Sun className="text-orange-400" size={22} />
        </div>

        <div>
          <h2 className="text-xl font-semibold text-white">
            Daily Summary
          </h2>

          <p className="text-sm text-zinc-400">
            Here's your email activity today
          </p>
        </div>
      </div>

      {/* Greeting */}

      <div className="mt-6 rounded-2xl border border-zinc-800 bg-[#11151C] p-5">
        <p className="text-zinc-400 text-sm">
          Today's Overview
        </p>

        <h3 className="mt-1 text-2xl font-bold text-white">
          {digest?.totalEmails || 0} Emails 📧
        </h3>

        <p className="mt-3 text-sm leading-6 text-zinc-400">
          {digest?.meetings ? `You have ${digest.meetings} meeting${digest.meetings > 1 ? 's' : ''} today. ` : ''}
          {digest?.deadlines ? `${digest.deadlines} deadline${digest.deadlines > 1 ? 's' : ''} to track.` : 'No urgent deadlines.'}
        </p>
      </div>

      {/* Stats */}

      <div className="mt-6 space-y-4">
        {stats.map((item) => (
          <div
            key={item.label}
            className="
              flex
              items-center
              justify-between
              rounded-2xl
              border
              border-zinc-800
              bg-[#11151C]
              p-4
              transition-all
              duration-300
              hover:border-zinc-700
              hover:bg-[#151A22]
            "
          >
            <div className="flex items-center gap-4">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.bg}`}
              >
                <item.icon
                  className={item.color}
                  size={20}
                />
              </div>

              <span className="text-zinc-300">
                {item.label}
              </span>
            </div>

            <span className="font-semibold text-white">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
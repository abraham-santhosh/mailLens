import {
  Sparkles,
  Briefcase,
  Plane,
  CreditCard,
  ChevronRight,
  AlertTriangle,
  CalendarDays,
} from "lucide-react";

export default function AIAssistant({ aiSummary }) {
  const suggestions = aiSummary?.highPriority?.slice(0, 3).map((email, index) => ({
    id: index + 1,
    icon: email.meeting?.hasMeeting ? CalendarDays : email.deadline?.hasDeadline ? AlertTriangle : Briefcase,
    title: email.subject || "High Priority Email",
    description: email.summary || email.snippet?.substring(0, 80) + "...",
  })) || [
    {
      id: 1,
      icon: Briefcase,
      title: "You have an interview callback!",
      description: "HR from Google replied to your email.",
    },
    {
      id: 2,
      icon: Plane,
      title: "Travel plans this weekend?",
      description: "Check-in opens for your Air India flight.",
    },
    {
      id: 3,
      icon: CreditCard,
      title: "Payment reminder",
      description: "SBI Card statement is ready to review.",
    },
  ];
  return (
    <div className="w-full rounded-3xl border border-zinc-800 bg-[#0C0F14] p-6">
      {/* Header */}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Sparkles className="h-5 w-5 text-violet-400" />

          <h2 className="text-xl font-semibold text-white">
            MailLens AI Assistant
          </h2>
        </div>

        <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-[10px] font-semibold tracking-wider text-violet-300">
          BETA
        </span>
      </div>

      {/* Subtitle */}

      <p className="mt-3 text-sm text-zinc-400">
        {aiSummary ? `${aiSummary.totalProcessed || 0} emails analyzed` : "Here's what matters today, Abraham"}
      </p>

      {/* Cards */}

      <div className="mt-6 space-y-4">
        {suggestions.map((item) => (
          <div
            key={item.id}
            className="
              rounded-2xl
              border
              border-zinc-800
              bg-[#11151C]
              p-5
              transition-all
              duration-300
              hover:border-violet-500/30
              hover:bg-[#151A22]
              hover:shadow-lg
            "
          >
            <div className="flex items-start justify-between">
              <div className="flex gap-4">
                {/* Icon */}

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                  <item.icon size={20} />
                </div>

                {/* Content */}

                <div>
                  <h3 className="text-base font-semibold text-white">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-sm text-zinc-400">
                    {item.description}
                  </p>

                  <button
                    className="
                      mt-4
                      rounded-xl
                      border
                      border-zinc-700
                      bg-zinc-900
                      px-4
                      py-2
                      text-sm
                      font-medium
                      text-white
                      transition
                      hover:border-violet-500/40
                      hover:bg-violet-500/10
                    "
                  >
                    View Email
                  </button>
                </div>
              </div>

              {/* Arrow */}

              <ChevronRight
                size={20}
                className="mt-1 text-zinc-500"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
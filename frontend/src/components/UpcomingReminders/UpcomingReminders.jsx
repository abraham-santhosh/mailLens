import {
  CalendarDays,
  Briefcase,
  Plane,
  CreditCard,
  GraduationCap,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";

export default function UpcomingReminders({ reminders = [] }) {
  const defaultReminders = [
    {
      id: 1,
      icon: Briefcase,
      title: "Google Interview",
      date: "Tomorrow • 10:00 AM",
      color: "bg-blue-500/10",
      iconColor: "text-blue-400",
      priority: "High",
    },
    {
      id: 2,
      icon: Plane,
      title: "Air India Check-in",
      date: "Friday • 6:30 PM",
      color: "bg-violet-500/10",
      iconColor: "text-violet-400",
      priority: "Upcoming",
    },
    {
      id: 3,
      icon: CreditCard,
      title: "SBI Card Payment",
      date: "Due in 3 Days",
      color: "bg-emerald-500/10",
      iconColor: "text-emerald-400",
      priority: "Medium",
    },
    {
      id: 4,
      icon: GraduationCap,
      title: "KTU Project Review",
      date: "Monday • 9:00 AM",
      color: "bg-orange-500/10",
      iconColor: "text-orange-400",
      priority: "College",
    },
  ];

  const displayReminders = reminders.length > 0 ? reminders.map((reminder, index) => ({
    id: index + 1,
    icon: AlertTriangle,
    title: reminder.deadlineText || "Deadline",
    date: "Detected from email",
    color: "bg-red-500/10",
    iconColor: "text-red-400",
    priority: "Urgent",
  })) : defaultReminders;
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
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10">
          <CalendarDays
            className="text-blue-400"
            size={22}
          />
        </div>

        <div>
          <h2 className="text-xl font-semibold text-white">
            Upcoming Reminders
          </h2>

          <p className="text-sm text-zinc-400">
            Stay ahead of important events
          </p>
        </div>
      </div>

      {/* Reminder List */}

      <div className="mt-6 space-y-4">
        {displayReminders.map((item) => (
          <div
            key={item.id}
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
              hover:border-blue-500/20
              hover:bg-[#151A22]
            "
          >
            <div className="flex items-center gap-4">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}
              >
                <item.icon
                  className={item.iconColor}
                  size={20}
                />
              </div>

              <div>
                <h3 className="font-medium text-white">
                  {item.title}
                </h3>

                <p className="mt-1 text-sm text-zinc-400">
                  {item.date}
                </p>

                <span
                  className="
                    mt-2
                    inline-block
                    rounded-full
                    bg-zinc-800
                    px-3
                    py-1
                    text-xs
                    text-zinc-300
                  "
                >
                  {item.priority}
                </span>
              </div>
            </div>

            <ChevronRight
              size={18}
              className="text-zinc-500"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
import { ChevronDown } from "lucide-react";

const categoryColors = {
  "CATEGORY_PERSONAL": "#3B82F6",
  "CATEGORY_PROMOTIONS": "#8B5CF6",
  "CATEGORY_SOCIAL": "#06B6D4",
  "CATEGORY_UPDATES": "#F59E0B",
  "CATEGORY_FORUMS": "#10B981",
  "UNCATEGORIZED": "#71717A",
};

export default function Analytics({ analytics }) {
  const categoryBreakdown = analytics?.categoryBreakdown || {};
  const totalEmails = analytics?.inboxHealth?.totalEmails || 0;
  
  const categories = Object.entries(categoryBreakdown).map(([category, count]) => ({
    label: category.replace("CATEGORY_", "").replace("_", " ").toLowerCase(),
    value: totalEmails > 0 ? Math.round((count / totalEmails) * 100) : 0,
    color: categoryColors[category] || "#71717A",
  }));

  const gradient = categories.length > 0 
    ? `conic-gradient(${categories.map((cat, i) => {
        const prevPercent = categories.slice(0, i).reduce((sum, c) => sum + c.value, 0);
        const currPercent = prevPercent + cat.value;
        return `${cat.color} ${prevPercent}% ${currPercent}%`;
      }).join(", ")})`
    : `conic-gradient(#71717A 0% 100%)`;

  return (
    <div
      className="
        rounded-3xl
        border
        border-zinc-800
        bg-[#0C0F14]
        p-7
        transition-all
        duration-300
        hover:border-violet-500/20
        hover:shadow-lg
      "
    >
      {/* Header */}

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-white">
          Email Analytics
        </h2>

        <button
          className="
            flex items-center gap-2
            rounded-xl
            border
            border-zinc-700
            bg-zinc-900
            px-4
            py-2
            text-sm
            text-zinc-300
            transition
            hover:border-violet-500/30
            hover:bg-[#151A22]
          "
        >
          This Week
          <ChevronDown size={16} />
        </button>
      </div>

      {/* Content */}

      <div className="mt-8 flex flex-col items-center gap-10 lg:flex-row lg:items-center lg:justify-between">
        {/* Donut Chart */}

        <div className="relative flex items-center justify-center">
          <div
            className="h-64 w-64 rounded-full"
            style={{ background: gradient }}
          />

          <div className="absolute flex h-40 w-40 flex-col items-center justify-center rounded-full bg-[#0C0F14]">
            <h3 className="text-4xl font-bold text-white">
              {totalEmails.toLocaleString()}
            </h3>

            <p className="mt-2 text-sm text-zinc-400">
              Emails
            </p>
          </div>
        </div>

        {/* Legend */}

        <div className="w-full max-w-xs space-y-5">
          {categories.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />

                <span className="text-zinc-300">
                  {item.label}
                </span>
              </div>

              <span className="font-medium text-white">
                {item.value}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
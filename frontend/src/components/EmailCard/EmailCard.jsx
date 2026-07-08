import {
  Star,
  Circle,
  Paperclip,
  Sparkles,
} from "lucide-react";

export default function EmailCard({
  email,
  onClick,
  onToggleStar,
}) {
  function handleStar(e) {
    e.stopPropagation();

    onToggleStar(email.id);
  }

  const priority = email.priority || 50;
  const showPriorityBadge = priority >= 70;

  return (
    <div
      onClick={onClick}
      className="
        group
        bg-[#0C0F14]
        border
        border-zinc-800
        rounded-2xl
        p-5
        transition-all
        duration-300
        hover:border-zinc-700
        hover:bg-[#11151C]
        hover:shadow-xl
        hover:scale-[1.01]
        cursor-pointer
      "
    >
      {/* Top Row */}

      <div className="flex items-start justify-between">

        {/* Left */}

        <div className="flex gap-4">

          <img
            src={email.avatar}
            alt={email.from}
            className="w-12 h-12 rounded-full object-cover bg-zinc-800"
            onError={(e) => {
              e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                email.from
              )}&background=1F2937&color=ffffff`;
            }}
          />

          <div>

            <div className="flex items-center gap-2">

              {email.unread && (
                <Circle
                  size={10}
                  fill="#3B82F6"
                  className="text-blue-500"
                />
              )}

              <h3 className="font-semibold text-white">
                {email.from}
              </h3>

            </div>

            <h2 className="mt-2 text-lg font-medium text-zinc-100">
              {email.subject || "(No Subject)"}
            </h2>

            <p className="mt-1 text-sm text-zinc-400 line-clamp-2">
              {email.snippet}
            </p>

          </div>

        </div>

        {/* Right */}

        <div className="flex flex-col items-end gap-3">

          <span className="text-sm text-zinc-500">
            {email.date}
          </span>

          <div className="flex items-center gap-2">
            {showPriorityBadge && (
              <Sparkles size={16} className="text-violet-400" title="High Priority" />
            )}
            
            <Star
              size={20}
              onClick={handleStar}
              className={`
                cursor-pointer
                transition-all
                duration-200
                hover:scale-110
                ${
                  email.starred
                    ? "fill-yellow-400 text-yellow-400"
                    : "text-zinc-500 hover:text-yellow-400"
                }
              `}
            />
          </div>

        </div>

      </div>

      {/* Bottom */}

      <div className="mt-5 flex items-center justify-between">

        <div className="flex items-center gap-2">
          {email.category && (
            <span
              className="
                rounded-full
                bg-violet-500/10
                border
                border-violet-500/20
                px-3
                py-1
                text-xs
                text-violet-300
              "
            >
              {email.category.replace("CATEGORY_", "").replace("_", " ")}
            </span>
          )}
          
          <span
            className="
              rounded-full
              bg-blue-500/10
              border
              border-blue-500/20
              px-4
              py-1
              text-xs
              text-blue-300
            "
          >
            Email
          </span>
        </div>

        <Paperclip
          size={16}
          className="text-zinc-500"
        />

      </div>

    </div>
  );
}
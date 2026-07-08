import { Mail } from "lucide-react";

export default function EmptyInbox() {
  return (
    <div className="px-8 py-6">
      <div
        className="
          flex
          flex-col
          items-center
          justify-center
          rounded-3xl
          border
          border-zinc-800
          bg-[#0C0F14]
          min-h-[680px]
          text-center
          overflow-hidden
        "
      >
        {/* Illustration */}

      <img
        src="/images/empty-inbox.png"
        alt="Empty Inbox"
        className="w-[360px] object-contain"
        />

        {/* Title */}

        <h2 className="mt-8 text-5xl font-bold tracking-tight text-white">
          Your inbox is clear ✨
        </h2>

        {/* Description */}

        <p className="mt-5 max-w-lg text-xl leading-8 text-zinc-400">
          Great job! You've caught up with everything.
          <br />
          Take a break and relax.
        </p>

        {/* Button */}

        <button
          className="
            mt-10
            rounded-2xl
            border
            border-blue-500/40
            bg-blue-500/10
            px-8
            py-4
            text-white
            font-medium
            transition-all
            duration-300
            hover:scale-[1.03]
            hover:border-blue-400
            hover:shadow-[0_0_25px_rgba(59,130,246,0.35)]
          "
        >
          <div className="flex items-center gap-3">
            <Mail size={18} />
            Refresh
          </div>
        </button>
      </div>
    </div>
  );
}
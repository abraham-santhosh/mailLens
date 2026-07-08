export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#07090D]">
      {/* Fox */}

      <img
        src="/images/fox-running.png"
        alt="Loading"
        className="w-40 animate-bounce"
      />

      {/* Text */}

      <h2 className="mt-8 text-3xl font-bold text-white">
        Loading MailLens
      </h2>

      <p className="mt-2 text-zinc-400">
        Fetching your inbox
      </p>

      {/* Animated dots */}

      <div className="mt-8 flex gap-3">
        <span className="h-3 w-3 animate-bounce rounded-full bg-violet-500 [animation-delay:0ms]" />
        <span className="h-3 w-3 animate-bounce rounded-full bg-violet-500 [animation-delay:150ms]" />
        <span className="h-3 w-3 animate-bounce rounded-full bg-violet-500 [animation-delay:300ms]" />
      </div>
    </div>
  );
}
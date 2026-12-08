
/**
 * Email Card Loading Skeleton
 */
export function EmailCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="bg-[#0C0F14] border border-zinc-800 rounded-2xl p-5">
        <div className="flex items-start justify-between">
          <div className="flex gap-4">
            <div className="w-12 h-12 rounded-full bg-zinc-800"></div>
            <div className="flex-1 space-y-3">
              <div className="h-4 bg-zinc-800 rounded w-3/4"></div>
              <div className="h-6 bg-zinc-800 rounded w-full"></div>
              <div className="h-3 bg-zinc-800 rounded w-5/6"></div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-3">
            <div className="h-3 bg-zinc-800 rounded w-16"></div>
            <div className="w-5 h-5 bg-zinc-800 rounded"></div>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-4 bg-zinc-800 rounded w-16"></div>
            <div className="h-4 bg-zinc-800 rounded w-12"></div>
          </div>
          <div className="w-4 h-4 bg-zinc-800 rounded"></div>
        </div>
      </div>
    </div>
  );
}

/**
 * Inbox Loading Skeleton
 */
export function InboxSkeleton() {
  return (
    <div className="px-8 py-6">
      <div className="space-y-5">
        {Array(8).fill(0).map((_, index) => (
          <EmailCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

/**
 * Email Viewer Loading Skeleton
 */
export function EmailViewerSkeleton() {
  return (
    <div className="flex-1 overflow-y-auto bg-[#07090D] animate-pulse">
      <div className="flex items-center gap-4 border-b border-zinc-800 px-8 py-5">
        <div className="h-10 bg-zinc-800 rounded-xl w-24"></div>
        <div className="h-8 bg-zinc-800 rounded w-64"></div>
      </div>
      <div className="px-12 py-8 space-y-6">
        <div className="space-y-2">
          <div className="h-6 bg-zinc-800 rounded w-48"></div>
          <div className="h-4 bg-zinc-800 rounded w-64"></div>
        </div>
        <div className="space-y-2">
          <div className="h-4 bg-zinc-800 rounded w-full"></div>
          <div className="h-4 bg-zinc-800 rounded w-3/4"></div>
        </div>
        <div className="space-y-3">
          <div className="h-4 bg-zinc-800 rounded w-24"></div>
          <div className="space-y-2">
            <div className="h-12 bg-zinc-800 rounded w-full"></div>
            <div className="h-12 bg-zinc-800 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Sidebar Loading Skeleton
 */
export function SidebarSkeleton() {
  return (
    <div className="w-64 bg-[#07090D] border-r border-zinc-800 animate-pulse">
      <div className="p-4 space-y-4">
        <div className="h-10 bg-zinc-800 rounded-lg"></div>
        <div className="space-y-2">
          {Array(6).fill(0).map((_, index) => (
            <div key={index} className="h-8 bg-zinc-800 rounded"></div>
          ))}
        </div>
      </div>
    </div>
  );
}
import { SkeletonBlock } from "@/components/ui/loaders";

/** Same blocks as the real screen, so nothing jumps when it arrives. */
export default function StaffLoading() {
  return (
    <div className="app-screen">
      <div className="mx-auto max-w-7xl px-4 pt-3 lg:px-6">
        <p role="status" className="sr-only">
          Loading the waiter screen. ওয়েটার স্ক্রিন আসছে।
        </p>
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-5 w-40" />
          <SkeletonBlock className="ml-auto h-11 w-11" />
          <SkeletonBlock className="h-11 w-11" />
        </div>
        <div className="mt-4 grid gap-8 lg:grid-cols-[7fr_5fr]">
          <div className="space-y-4">
            <SkeletonBlock className="mb-7 h-9 w-48" />
            <SkeletonBlock className="h-40" />
            <SkeletonBlock className="h-40" />
            <SkeletonBlock className="h-40" />
          </div>
          <div className="hidden lg:block">
            <SkeletonBlock className="mb-7 h-9 w-32" />
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
              {Array.from({ length: 9 }, (_, i) => (
                <SkeletonBlock key={i} className="h-28" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

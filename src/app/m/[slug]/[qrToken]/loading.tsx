import { SkeletonBlock } from "@/components/ui/loaders";

/** Same blocks as the real menu, so nothing jumps when it arrives. */
export default function GuestMenuLoading() {
  return (
    <div className="app-screen">
      <div className="guest-head is-menu">
        <div className="mx-auto flex h-[10.75rem] max-w-3xl flex-col px-4 pt-3">
          <p role="status" className="sr-only">
            Loading the menu. মেনু আসছে।
          </p>
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-11 w-11" />
            <SkeletonBlock className="h-5 w-24" />
            <SkeletonBlock className="ml-auto h-11 w-16" />
            <SkeletonBlock className="h-11 w-11" />
          </div>
          <SkeletonBlock className="my-auto h-9 w-1/2" />
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4 pt-4">
        <SkeletonBlock className="h-12" />
        <div className="mt-4 flex gap-2">
          <SkeletonBlock className="h-11 w-14" />
          <SkeletonBlock className="h-11 w-32" />
          <SkeletonBlock className="h-11 w-24" />
        </div>
        <div className="mt-8 space-y-3">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="dish-card">
              <SkeletonBlock className="w-28 shrink-0 self-stretch rounded-none!" />
              <div className="flex-1 space-y-2 p-3">
                <SkeletonBlock className="h-5 w-2/3" />
                <SkeletonBlock className="h-4" />
                <SkeletonBlock className="h-5 w-16" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

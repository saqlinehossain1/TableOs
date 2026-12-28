import { SkeletonBlock } from "@/components/ui/loaders";

/** Same blocks as the real screen, so nothing jumps when it arrives. */
export default function KitchenLoading() {
  return (
    <div className="app-screen">
      <div className="mx-auto max-w-7xl px-4 pt-3 lg:px-6">
        <p role="status" className="sr-only">
          Loading the kitchen screen. রান্নাঘরের স্ক্রিন আসছে।
        </p>
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-5 w-40" />
          <SkeletonBlock className="ml-auto h-11 w-11" />
          <SkeletonBlock className="h-11 w-11" />
        </div>
        <div className="mt-4 flex flex-wrap justify-between gap-3">
          <SkeletonBlock className="h-12 w-56" />
          <SkeletonBlock className="h-12 w-48" />
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {[0, 1, 2].map((lane) => (
            <div key={lane} className={lane > 0 ? "max-lg:hidden" : undefined}>
              <SkeletonBlock className="h-6 w-24" />
              <SkeletonBlock className="mt-2 h-72" />
              <SkeletonBlock className="mt-3 h-52" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

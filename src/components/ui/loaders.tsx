import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function ButtonSpinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin", className)} />;
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn("animate-shimmer rounded-xl", className)} />;
}

export function DashboardSkeleton({
  title = "Loading workspace...",
}: {
  title?: string;
}) {
  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <SkeletonBlock className="h-9 w-9 rounded-xl" />
            <div className="space-y-1.5">
              <SkeletonBlock className="h-4 w-40" />
              <SkeletonBlock className="h-3 w-24" />
            </div>
          </div>
          <SkeletonBlock className="h-8 w-56 rounded-xl hidden md:block" />
          <SkeletonBlock className="h-9 w-24 rounded-xl" />
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-400">
          <ButtonSpinner className="h-3.5 w-3.5 text-orange-600" />
          <span>{title}</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <SkeletonBlock className="h-24 rounded-2xl border border-zinc-200" />
          <SkeletonBlock className="h-24 rounded-2xl border border-zinc-200" />
          <SkeletonBlock className="h-24 rounded-2xl border border-zinc-200" />
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <SkeletonBlock className="h-96 rounded-2xl border border-zinc-200 lg:col-span-7" />
          <SkeletonBlock className="h-96 rounded-2xl border border-zinc-200 lg:col-span-5" />
        </div>
      </main>
    </div>
  );
}

import { ButtonSpinner, SkeletonBlock } from "@/components/ui/loaders";

export default function GuestMenuLoading() {
  return (
    <div className="mx-auto min-h-screen max-w-md bg-[#FAF8F5] px-4 py-5 space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <SkeletonBlock className="h-9 w-9 rounded-xl" />
          <div className="space-y-1.5">
            <SkeletonBlock className="h-4 w-36" />
            <SkeletonBlock className="h-3 w-20" />
          </div>
        </div>
        <SkeletonBlock className="h-7 w-20 rounded-full" />
      </div>

      <SkeletonBlock className="h-32 rounded-2xl border border-zinc-200" />
      <SkeletonBlock className="h-10 rounded-full" />

      <div className="flex items-center justify-center gap-2 py-2 text-xs font-semibold text-zinc-500">
        <ButtonSpinner className="h-3.5 w-3.5 text-[#C2410C]" />
        <span>Loading live table menu...</span>
      </div>

      <div className="space-y-3">
        <SkeletonBlock className="h-28 rounded-2xl border border-zinc-200" />
        <SkeletonBlock className="h-28 rounded-2xl border border-zinc-200" />
        <SkeletonBlock className="h-28 rounded-2xl border border-zinc-200" />
      </div>
    </div>
  );
}

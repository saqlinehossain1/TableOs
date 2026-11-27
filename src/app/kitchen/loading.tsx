import { SkeletonBlock } from "@/components/ui/loaders";

export default function KitchenLoading() {
  return (
    <div className="min-h-screen bg-slate-950 px-6 py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <SkeletonBlock className="h-16 rounded-2xl bg-slate-900" />
        <div className="grid gap-5 lg:grid-cols-3">
          <SkeletonBlock className="h-96 rounded-3xl bg-slate-900" />
          <SkeletonBlock className="h-96 rounded-3xl bg-slate-900" />
          <SkeletonBlock className="h-96 rounded-3xl bg-slate-900" />
        </div>
      </div>
    </div>
  );
}

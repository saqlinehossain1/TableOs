import { SkeletonBlock } from "@/components/ui/loaders";

/** Title, action and rows, the same places as on every admin page. */
export default function AdminLoading() {
  return (
    <div>
      <p role="status" className="sr-only">
        Loading. লোড হচ্ছে।
      </p>
      <div className="flex items-end justify-between gap-3">
        <SkeletonBlock className="h-12 w-40" />
        <SkeletonBlock className="h-12 w-32" />
      </div>
      <SkeletonBlock className="mt-5 h-28" />
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <SkeletonBlock className="h-72" />
        <SkeletonBlock className="h-72" />
      </div>
    </div>
  );
}

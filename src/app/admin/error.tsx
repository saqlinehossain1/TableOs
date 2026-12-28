"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { useAdmin } from "@/components/admin-shell";
import { Notice } from "@/components/ui/app-kit";

export default function AdminError({ reset }: { reset: () => void }) {
  const { t, common } = useAdmin();
  const router = useRouter();
  return (
    <Notice tone="danger" className="max-w-xl">
      <p>{t.error.page}</p>
      <button
        type="button"
        onClick={() =>
          startTransition(() => {
            router.refresh();
            reset();
          })
        }
        className="min-h-11 font-semibold underline underline-offset-4"
      >
        {common.retry}
      </button>
    </Notice>
  );
}

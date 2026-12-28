"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { PageFailed } from "@/components/page-failed";

/** Guest menu, waiter, kitchen and sign-in pages all land here when they fail. */
export default function PageError({ reset }: { reset: () => void }) {
  const router = useRouter();
  return (
    <PageFailed
      onRetry={() =>
        startTransition(() => {
          router.refresh();
          reset();
        })
      }
    />
  );
}

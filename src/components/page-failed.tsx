import { PlainPage } from "@/components/plain-page";

export function PageFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <>
      {/* The page may have failed before it had a title of its own. */}
      <title>This page did not load · TableOS</title>
      <PlainPage
        title="This page did not load"
        text="Check your internet and try again. Orders that were already sent are safe."
        titleBn="পাতাটি খোলেনি"
        textBn="ইন্টারনেট দেখে আবার চেষ্টা করুন। আগে পাঠানো অর্ডার ঠিক আছে।"
      >
        <button type="button" onClick={onRetry} className="ui-button is-primary">
          Try again, <span lang="bn">আবার চেষ্টা করুন</span>
        </button>
      </PlainPage>
    </>
  );
}

"use client";

import { PageFailed } from "@/components/page-failed";
import "./globals.css";
import "./app-ui.css";

/** Only when the layout around every page fails, so it brings its own <html>. */
export default function GlobalError() {
  return (
    <html lang="en">
      <body>
        <PageFailed onRetry={() => window.location.reload()} />
      </body>
    </html>
  );
}

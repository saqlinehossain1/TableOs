import type { Instrumentation } from "next";

/**
 * One line for every request that failed, so a host's log search can find and
 * count them. The page pattern is logged instead of the address, because the
 * address of a guest page holds the code of a table. Error texts can hold what
 * someone typed, so only the kind of error is written.
 */
export const onRequestError: Instrumentation.onRequestError = (
  error,
  request,
  context,
) => {
  const { name, digest, cause } = error as Error & { digest?: string };
  console.error(
    JSON.stringify({
      event: "request_failed",
      at: new Date().toISOString(),
      method: request.method,
      route: context.routePath,
      error: name,
      code: (cause as { code?: string } | undefined)?.code,
      digest,
    }),
  );
};

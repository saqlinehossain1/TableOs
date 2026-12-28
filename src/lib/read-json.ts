/** Enough for any form or order. Routes that take a picture ask for more. */
const DEFAULT_LIMIT = 100_000;

/**
 * Like request.json(), but stops as soon as the body is too large. Without it
 * anyone could make the server read and check megabytes, while others wait.
 */
export async function readJson(
  request: Request,
  limit = DEFAULT_LIMIT,
): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > limit) {
    throw new Error("Body too large");
  }
  const reader = request.body?.getReader();
  if (!reader) throw new Error("No body");

  // The header can be missing or wrong, so the bytes are counted as well.
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Error("Body too large");
    }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  // This character cannot be stored in Postgres, and no form ever sends it.
  if (text.includes("\\u0000")) throw new Error("Unusable character");
  return JSON.parse(text);
}

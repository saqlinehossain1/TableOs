// Next.js writes the same line into next-env.d.ts, but git ignores that file.
// Without this one a fresh copy cannot check the types of imported pictures.
/// <reference types="next/image-types/global" />

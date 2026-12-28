export const MIN_PASSWORD = 8;
/** The super admin can open every restaurant. */
export const MIN_ADMIN_PASSWORD = 12;

/** bcrypt reads only the first 72 bytes, so a longer password would be cut. */
export const fitsBcrypt = (value: string) =>
  new TextEncoder().encode(value).length <= 72;

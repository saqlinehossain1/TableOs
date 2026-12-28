/**
 * The owner keeps the main powers. A manager looks after waiters and the
 * kitchen, but not after other managers or the owner.
 */
export function mayManagePerson(myRole: string, role: string): boolean {
  return myRole === "OWNER" || (role !== "OWNER" && role !== "MANAGER");
}

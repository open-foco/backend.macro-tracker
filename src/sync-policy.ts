/** Last-write-wins: the incoming write is only accepted if strictly newer. */
export function shouldAcceptIncoming(existingUpdatedAt: string | null, incomingUpdatedAt: string): boolean {
  if (existingUpdatedAt === null) return true;
  return new Date(incomingUpdatedAt) > new Date(existingUpdatedAt);
}

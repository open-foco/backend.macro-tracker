import { shouldAcceptIncoming } from './sync-policy.js';
import { VersionedRecord } from './sync-types.js';

/**
 * Pure merge decision, no I/O: given what's stored and what the client sent
 * for one record, which one wins? Kept separate from the SQLite layer so the
 * actual merge policy is testable without a database.
 */
export function resolveWinner(existing: VersionedRecord | null, incoming?: VersionedRecord): VersionedRecord | null {
  if (!incoming) return existing;
  if (!existing) return incoming;
  return shouldAcceptIncoming(existing.updatedAt, incoming.updatedAt) ? incoming : existing;
}

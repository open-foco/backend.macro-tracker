/**
 * The backend doesn't need to know the shape of `data` — it's an opaque
 * blob owned by the app. Merge decisions only ever look at `updatedAt`.
 */
export interface VersionedRecord {
  data: unknown;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface SyncChangeset {
  goals?: VersionedRecord;
  settings?: VersionedRecord;
  dayLogs?: Record<string, VersionedRecord>;
  favorites?: Record<string, VersionedRecord>;
  savedMeals?: Record<string, VersionedRecord>;
}

export interface SyncState {
  goals: VersionedRecord | null;
  settings: VersionedRecord | null;
  dayLogs: Record<string, VersionedRecord>;
  favorites: Record<string, VersionedRecord>;
  savedMeals: Record<string, VersionedRecord>;
}

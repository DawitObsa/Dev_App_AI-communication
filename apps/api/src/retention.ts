import type { AppConfig } from "./config.js";
import type { Storage } from "./types.js";

export type RetentionCleanupResult = {
  enabled: boolean;
  cutoff: Date | null;
  deletedConversations: number;
};

/**
 * Runs one bounded cleanup batch. It is disabled by default and never deletes
 * users, sessions, consents, or audit events. A scheduler may call this helper
 * repeatedly after the operator explicitly enables the retention settings.
 */
export async function runConfiguredRetentionCleanup(store: Storage, config: AppConfig, now = new Date()): Promise<RetentionCleanupResult> {
  if (!config.retentionCleanupEnabled || config.dataRetentionDays === null) {
    return { enabled: false, cutoff: null, deletedConversations: 0 };
  }
  const cutoff = new Date(now.getTime() - config.dataRetentionDays * 24 * 60 * 60 * 1_000);
  const deletedConversations = await store.deleteExpiredConversations(cutoff, config.retentionBatchSize);
  return { enabled: true, cutoff, deletedConversations };
}

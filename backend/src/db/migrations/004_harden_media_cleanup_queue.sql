-- StyleVault Phase 8.6: Add exponential backoff scheduling to media_cleanup_queue
ALTER TABLE media_cleanup_queue
  ADD COLUMN IF NOT EXISTS next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_media_cleanup_due
  ON media_cleanup_queue (next_attempt_at ASC, created_at ASC)
  WHERE resolved_at IS NULL;

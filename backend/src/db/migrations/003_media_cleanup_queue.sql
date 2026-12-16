-- StyleVault Phase 8.2: Media Cleanup Queue for Retryable Cloudinary Asset Cleanup
CREATE TABLE IF NOT EXISTS media_cleanup_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id VARCHAR(255) NOT NULL,
  reason VARCHAR(50) NOT NULL CHECK (
    reason IN ('create_rollback', 'replace_old_image', 'replace_rollback', 'item_deleted')
  ),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  last_error TEXT NULL,
  resolved_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_attempted_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS idx_media_cleanup_pending
  ON media_cleanup_queue (created_at ASC)
  WHERE resolved_at IS NULL;

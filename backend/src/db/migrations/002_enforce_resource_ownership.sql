-- StyleVault Phase 7: Database-Level Resource Ownership Integrity
-- Enforces same-user ownership on clothing_item_tags and outfit_items via composite FKs.

-- 1. Validate existing data before adding constraints (fail safely without modifying data)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM clothing_item_tags cit
    JOIN clothing_items ci ON ci.id = cit.clothing_item_id
    JOIN tags t ON t.id = cit.tag_id
    WHERE ci.user_id <> t.user_id
  ) THEN
    RAISE EXCEPTION 'Cross-user clothing_item_tags records detected; aborting migration.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM outfit_items oi
    JOIN outfits o ON o.id = oi.outfit_id
    JOIN clothing_items ci ON ci.id = oi.clothing_item_id
    WHERE o.user_id <> ci.user_id
  ) THEN
    RAISE EXCEPTION 'Cross-user outfit_items records detected; aborting migration.';
  END IF;
END $$;

-- 2. Add composite unique constraints on parent tables as composite FK targets
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_clothing_items_id_user') THEN
    ALTER TABLE clothing_items ADD CONSTRAINT uq_clothing_items_id_user UNIQUE (id, user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_tags_id_user') THEN
    ALTER TABLE tags ADD CONSTRAINT uq_tags_id_user UNIQUE (id, user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_outfits_id_user') THEN
    ALTER TABLE outfits ADD CONSTRAINT uq_outfits_id_user UNIQUE (id, user_id);
  END IF;
END $$;

-- 3. Strengthen clothing_item_tags with user_id and composite FKs
ALTER TABLE clothing_item_tags ADD COLUMN IF NOT EXISTS user_id UUID;

UPDATE clothing_item_tags cit
SET user_id = ci.user_id
FROM clothing_items ci
WHERE ci.id = cit.clothing_item_id
  AND cit.user_id IS NULL;

ALTER TABLE clothing_item_tags ALTER COLUMN user_id SET NOT NULL;

ALTER TABLE clothing_item_tags DROP CONSTRAINT IF EXISTS clothing_item_tags_clothing_item_id_fkey;
ALTER TABLE clothing_item_tags DROP CONSTRAINT IF EXISTS clothing_item_tags_tag_id_fkey;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_clothing_item_tags_item_user') THEN
    ALTER TABLE clothing_item_tags
      ADD CONSTRAINT fk_clothing_item_tags_item_user
      FOREIGN KEY (clothing_item_id, user_id)
      REFERENCES clothing_items (id, user_id)
      ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_clothing_item_tags_tag_user') THEN
    ALTER TABLE clothing_item_tags
      ADD CONSTRAINT fk_clothing_item_tags_tag_user
      FOREIGN KEY (tag_id, user_id)
      REFERENCES tags (id, user_id)
      ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_clothing_item_tags_user
  ON clothing_item_tags (user_id);

-- 4. Strengthen outfit_items with user_id and composite FKs
ALTER TABLE outfit_items ADD COLUMN IF NOT EXISTS user_id UUID;

UPDATE outfit_items oi
SET user_id = o.user_id
FROM outfits o
WHERE o.id = oi.outfit_id
  AND oi.user_id IS NULL;

ALTER TABLE outfit_items ALTER COLUMN user_id SET NOT NULL;

ALTER TABLE outfit_items DROP CONSTRAINT IF EXISTS outfit_items_outfit_id_fkey;
ALTER TABLE outfit_items DROP CONSTRAINT IF EXISTS outfit_items_clothing_item_id_fkey;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_outfit_items_outfit_user') THEN
    ALTER TABLE outfit_items
      ADD CONSTRAINT fk_outfit_items_outfit_user
      FOREIGN KEY (outfit_id, user_id)
      REFERENCES outfits (id, user_id)
      ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_outfit_items_clothing_user') THEN
    ALTER TABLE outfit_items
      ADD CONSTRAINT fk_outfit_items_clothing_user
      FOREIGN KEY (clothing_item_id, user_id)
      REFERENCES clothing_items (id, user_id)
      ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_outfit_items_user
  ON outfit_items (user_id);

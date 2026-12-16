-- StyleVault Initial PostgreSQL Schema (Phase 5)
-- Matches docs/DATABASE_SCHEMA.md (7 core tables)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower
  ON users (LOWER(email));

-- 2. clothing_items
CREATE TABLE IF NOT EXISTS clothing_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (
    category IN ('tops', 'bottoms', 'outerwear', 'dresses', 'ethnic_wear', 'footwear', 'accessories')
  ),
  color VARCHAR(50) NOT NULL,
  fit VARCHAR(50) NOT NULL CHECK (
    fit IN ('slim', 'regular', 'tailored', 'relaxed', 'oversized', 'draped', 'cropped')
  ),
  brand VARCHAR(100) NULL,
  gender VARCHAR(30) NULL CHECK (
    gender IN ('unisex', 'womens', 'mens')
  ),
  season VARCHAR(30) NOT NULL DEFAULT 'all_season' CHECK (
    season IN ('all_season', 'autumn_winter', 'spring_summer')
  ),
  is_favourite BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT NULL,
  image_public_id VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clothing_user_created
  ON clothing_items (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_clothing_user_filters
  ON clothing_items (user_id, category, color, season, is_favourite);

-- 3. tags (user-scoped private tag namespace)
CREATE TABLE IF NOT EXISTS tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

-- 4. clothing_item_tags
CREATE TABLE IF NOT EXISTS clothing_item_tags (
  clothing_item_id UUID NOT NULL REFERENCES clothing_items(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (clothing_item_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_item_tags_tag
  ON clothing_item_tags (tag_id);

-- 5. outfits
CREATE TABLE IF NOT EXISTS outfits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  occasion VARCHAR(60) NOT NULL CHECK (
    occasion IN ('casual', 'everyday', 'formal', 'work', 'streetwear', 'occasionwear', 'ethnic_wear', 'gallery', 'travel')
  ),
  season VARCHAR(30) NOT NULL DEFAULT 'all_season' CHECK (
    season IN ('all_season', 'autumn_winter', 'spring_summer')
  ),
  gender VARCHAR(30) NULL CHECK (
    gender IN ('unisex', 'womens', 'mens')
  ),
  is_favourite BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_outfits_user_filters
  ON outfits (user_id, occasion, season, is_favourite, created_at DESC);

-- 6. outfit_items
CREATE TABLE IF NOT EXISTS outfit_items (
  outfit_id UUID NOT NULL REFERENCES outfits(id) ON DELETE CASCADE,
  clothing_item_id UUID NOT NULL REFERENCES clothing_items(id) ON DELETE CASCADE,
  pos_x NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (pos_x >= 0 AND pos_x <= 100),
  pos_y NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (pos_y >= 0 AND pos_y <= 100),
  width_pct NUMERIC(5,2) NOT NULL DEFAULT 25 CHECK (width_pct > 0 AND width_pct <= 100),
  z_index INTEGER NOT NULL DEFAULT 1 CHECK (z_index >= 0 AND z_index <= 1000),
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (outfit_id, clothing_item_id)
);

CREATE INDEX IF NOT EXISTS idx_outfit_items_clothing
  ON outfit_items (clothing_item_id);

-- 7. sessions
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash VARCHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ NULL,
  user_agent TEXT NULL,
  ip_address INET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_active
  ON sessions (user_id)
  WHERE revoked_at IS NULL;

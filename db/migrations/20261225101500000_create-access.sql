-- Up Migration
CREATE TABLE hotels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  city text NOT NULL,
  address text NOT NULL,
  phone text,
  check_in_time time NOT NULL DEFAULT '14:00',
  check_out_time time NOT NULL DEFAULT '12:00'
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  phone text UNIQUE CHECK (phone ~ '^\+[1-9][0-9]{8,14}$'),
  password_hash text,
  is_active boolean NOT NULL DEFAULT true,
  -- Демо-сотрудник входит кнопкой: ни телефона, ни пароля у него нет.
  demo_role text UNIQUE CHECK (demo_role IN ('admin', 'reception')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (demo_role IS NULL AND phone IS NOT NULL AND password_hash IS NOT NULL)
    OR (demo_role IS NOT NULL AND phone IS NULL AND password_hash IS NULL)
  )
);

CREATE TABLE hotel_members (
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  hotel_id uuid NOT NULL REFERENCES hotels (id) ON DELETE RESTRICT,
  role text NOT NULL CHECK (role IN ('admin', 'reception')),
  PRIMARY KEY (user_id, hotel_id)
);
CREATE INDEX hotel_members_hotel_idx ON hotel_members (hotel_id);

CREATE TABLE sessions (
  token_hash bytea PRIMARY KEY,
  user_id uuid NOT NULL,
  hotel_id uuid NOT NULL,
  expires_at timestamptz NOT NULL,
  -- Открыть можно только свою гостиницу; потеря доступа закрывает сессию.
  FOREIGN KEY (user_id, hotel_id)
    REFERENCES hotel_members (user_id, hotel_id) ON DELETE CASCADE
);
CREATE INDEX sessions_user_idx ON sessions (user_id, hotel_id);

CREATE TABLE login_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  phone text,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_phone_idx ON login_attempts (phone, created_at);
CREATE INDEX login_attempts_ip_idx ON login_attempts (ip, created_at);
CREATE INDEX login_attempts_created_idx ON login_attempts (created_at);

CREATE TABLE audit_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hotel_id uuid NOT NULL REFERENCES hotels (id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  action text NOT NULL,
  entity_id text,
  reason text,
  changes jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_log_hotel_idx ON audit_log (hotel_id, id DESC);
CREATE INDEX audit_log_user_idx ON audit_log (user_id);

-- Down Migration
DROP TABLE audit_log, login_attempts, sessions, hotel_members, users, hotels;

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ============ 1. MANDATORY TABLES ============
CREATE TABLE users (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  first_name    VARCHAR(80)  NOT NULL,
  last_name     VARCHAR(80)  NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone         VARCHAR(40),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE UNIQUE INDEX users_email_unique ON users (lower(email));

CREATE TABLE roles (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(50) NOT NULL UNIQUE,
  description TEXT
);

CREATE TABLE user_roles (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id     INT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role_id)
);

CREATE TABLE permissions (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(80) NOT NULL UNIQUE,
  description TEXT
);

CREATE TABLE role_permissions (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  role_id       INT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id INT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  UNIQUE (role_id, permission_id)
);

CREATE TABLE refresh_tokens (
  id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ
);

CREATE TABLE audit_logs (
  id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id    INT REFERENCES users(id) ON DELETE SET NULL,
  action     VARCHAR(80) NOT NULL,
  entity     VARCHAR(80) NOT NULL,
  entity_id  VARCHAR(80),
  old_value  JSONB,
  new_value  JSONB,
  ip_address VARCHAR(64)
);

CREATE TABLE notifications (
  id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type    VARCHAR(50)  NOT NULL,
  title   VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE settings (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key         VARCHAR(80) NOT NULL UNIQUE,
  value       TEXT NOT NULL,
  description TEXT
);

CREATE TABLE files (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entity      VARCHAR(40)  NOT NULL CHECK (entity IN ('user', 'car')),
  entity_id   INT NOT NULL,
  filename    VARCHAR(255) NOT NULL,
  file_path   VARCHAR(255) NOT NULL UNIQUE,
  file_size   INT NOT NULL CHECK (file_size > 0),
  uploaded_by INT REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX files_entity_idx ON files (entity, entity_id);

-- ============ 2. DOMAIN TABLES ============
CREATE TABLE brands (
  id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name    VARCHAR(80) NOT NULL UNIQUE,
  country VARCHAR(80)
);

CREATE TABLE car_categories (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        VARCHAR(80) NOT NULL UNIQUE,
  description TEXT
);

-- Seats, doors and category depend on the model, not on each car (3NF)
CREATE TABLE car_models (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  brand_id    INT NOT NULL REFERENCES brands(id) ON DELETE RESTRICT,
  category_id INT NOT NULL REFERENCES car_categories(id) ON DELETE RESTRICT,
  name        VARCHAR(80) NOT NULL,
  seats       SMALLINT NOT NULL CHECK (seats BETWEEN 1 AND 60),
  doors       SMALLINT NOT NULL CHECK (doors BETWEEN 1 AND 8),
  UNIQUE (brand_id, name)
);

CREATE TABLE locations (
  id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name    VARCHAR(120) NOT NULL UNIQUE,
  city    VARCHAR(80)  NOT NULL,
  address VARCHAR(255) NOT NULL,
  phone   VARCHAR(40)
);

CREATE TABLE features (
  id   INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE cars (
  id           INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  model_id     INT NOT NULL REFERENCES car_models(id) ON DELETE RESTRICT,
  location_id  INT NOT NULL REFERENCES locations(id) ON DELETE RESTRICT,
  plate_number VARCHAR(20) NOT NULL UNIQUE,
  vin          VARCHAR(17) UNIQUE,
  year         SMALLINT NOT NULL CHECK (year BETWEEN 1980 AND 2100),
  color        VARCHAR(40) NOT NULL,
  mileage      INT NOT NULL DEFAULT 0 CHECK (mileage >= 0),
  transmission VARCHAR(20) NOT NULL CHECK (transmission IN ('manual', 'automatic')),
  fuel_type    VARCHAR(20) NOT NULL CHECK (fuel_type IN ('petrol', 'diesel', 'hybrid', 'electric')),
  daily_rate   NUMERIC(10,2) NOT NULL CHECK (daily_rate > 0),
  status       VARCHAR(20) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'maintenance', 'retired')),
  is_featured  BOOLEAN NOT NULL DEFAULT FALSE,
  description  TEXT
);
CREATE INDEX cars_status_rate_idx ON cars (status, daily_rate);

CREATE TABLE car_features (
  id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  car_id     INT NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  feature_id INT NOT NULL REFERENCES features(id) ON DELETE CASCADE,
  UNIQUE (car_id, feature_id)
);

CREATE TABLE extras (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          VARCHAR(80) NOT NULL UNIQUE,
  description   TEXT,
  price_per_day NUMERIC(10,2) NOT NULL CHECK (price_per_day >= 0)
);

CREATE TABLE insurance_plans (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          VARCHAR(80) NOT NULL UNIQUE,
  description   TEXT,
  price_per_day NUMERIC(10,2) NOT NULL CHECK (price_per_day >= 0)
);

CREATE TABLE promotions (
  id               INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code             VARCHAR(40) NOT NULL UNIQUE CHECK (code = upper(code)),
  description      TEXT,
  discount_percent NUMERIC(5,2) NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 90),
  valid_from       DATE NOT NULL,
  valid_to         DATE NOT NULL,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  CHECK (valid_to >= valid_from)
);

-- daily_rate / insurance_rate / discount_percent are price snapshots at booking time.
-- Totals are never stored: they are derived in the booking_details view (3NF).
CREATE TABLE bookings (
  id                  INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id             INT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  car_id              INT NOT NULL REFERENCES cars(id) ON DELETE RESTRICT,
  pickup_location_id  INT NOT NULL REFERENCES locations(id) ON DELETE RESTRICT,
  dropoff_location_id INT NOT NULL REFERENCES locations(id) ON DELETE RESTRICT,
  insurance_plan_id   INT REFERENCES insurance_plans(id) ON DELETE RESTRICT,
  promotion_id        INT REFERENCES promotions(id) ON DELETE RESTRICT,
  start_date          DATE NOT NULL,
  end_date            DATE NOT NULL,
  status              VARCHAR(20) NOT NULL DEFAULT 'pending'
                      CHECK (status IN ('pending', 'confirmed', 'active', 'completed', 'cancelled')),
  daily_rate          NUMERIC(10,2) NOT NULL,
  insurance_rate      NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount_percent    NUMERIC(5,2)  NOT NULL DEFAULT 0,
  notes               TEXT,
  CHECK (end_date >= start_date),
  -- The database itself makes double booking impossible, even for simultaneous requests
  CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
    car_id WITH =, daterange(start_date, end_date, '[]') WITH &&
  ) WHERE (status IN ('pending', 'confirmed', 'active'))
);
CREATE INDEX bookings_status_idx ON bookings (status, start_date);

CREATE TABLE booking_extras (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id    INT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  extra_id      INT NOT NULL REFERENCES extras(id) ON DELETE RESTRICT,
  quantity      SMALLINT NOT NULL CHECK (quantity BETWEEN 1 AND 10),
  price_per_day NUMERIC(10,2) NOT NULL,
  UNIQUE (booking_id, extra_id)
);

CREATE TABLE booking_status_history (
  id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id INT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  old_status VARCHAR(20),
  new_status VARCHAR(20) NOT NULL,
  note       TEXT
);

CREATE TABLE payments (
  id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id INT NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  amount     NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  method     VARCHAR(20) NOT NULL CHECK (method IN ('cash', 'card_terminal', 'bank_transfer')),
  status     VARCHAR(20) NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'refunded')),
  reference  VARCHAR(120)
);

CREATE TABLE reviews (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  booking_id  INT NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  is_approved BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE maintenance_records (
  id             INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  car_id         INT NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  type           VARCHAR(80) NOT NULL,
  description    TEXT,
  cost           NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (cost >= 0),
  scheduled_date DATE NOT NULL,
  status         VARCHAR(20) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed'))
);

CREATE TABLE favorites (
  id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  car_id  INT NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
  UNIQUE (user_id, car_id)
);

CREATE TABLE cms_contents (
  id    INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key   VARCHAR(60) NOT NULL UNIQUE,
  value JSONB NOT NULL
);

-- One support thread per customer; sender_id is the customer or a staff member
CREATE TABLE messages (
  id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_id   INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body        TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  read_at     TIMESTAMPTZ
);

-- ============ 3. AUDIT COLUMNS, TRIGGERS, FK INDEXES (every table) ============
CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DO $$
DECLARE t TEXT; fk RECORD;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'schema_migrations' LOOP
    EXECUTE format('ALTER TABLE %I
      ADD COLUMN created_by INT REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN updated_by INT REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now()', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t || '_updated_at', t);
  END LOOP;
  FOR fk IN
    SELECT c.conrelid::regclass::text AS tbl, a.attname AS col
    FROM pg_constraint c JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
    WHERE c.contype = 'f' AND c.connamespace = 'public'::regnamespace
      AND a.attname NOT IN ('created_by', 'updated_by')
  LOOP
    EXECUTE format('CREATE INDEX %I ON %s (%I)', fk.tbl || '_' || fk.col || '_fk_idx', fk.tbl, fk.col);
  END LOOP;
END $$;
CREATE INDEX notifications_unread_idx ON notifications (user_id) WHERE NOT is_read;
CREATE INDEX audit_logs_created_idx ON audit_logs (created_at DESC);

-- ============ 4. VIEW: derived totals ============
CREATE VIEW booking_details AS
SELECT b.*,
       d.days,
       round(d.days * (b.daily_rate + b.insurance_rate + COALESCE(x.per_day, 0)), 2) AS subtotal,
       round(d.days * (b.daily_rate + b.insurance_rate + COALESCE(x.per_day, 0)) * (1 - b.discount_percent / 100), 2) AS total,
       COALESCE(p.paid, 0) AS paid
FROM bookings b
CROSS JOIN LATERAL (SELECT GREATEST(b.end_date - b.start_date, 1) AS days) d
LEFT JOIN LATERAL (SELECT sum(price_per_day * quantity) AS per_day FROM booking_extras WHERE booking_id = b.id) x ON TRUE
LEFT JOIN LATERAL (SELECT sum(amount) AS paid FROM payments WHERE booking_id = b.id AND status = 'completed') p ON TRUE;

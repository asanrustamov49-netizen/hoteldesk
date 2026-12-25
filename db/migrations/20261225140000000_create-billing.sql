-- Up Migration
ALTER TABLE room_types ADD COLUMN description text CHECK (char_length(description) <= 300);
-- Удержание при отмене или незаезде.
ALTER TABLE bookings ADD COLUMN retention numeric(12, 2) NOT NULL DEFAULT 0
  CHECK (retention >= 0);

CREATE TABLE services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id uuid NOT NULL REFERENCES hotels (id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  price numeric(12, 2) NOT NULL CHECK (price >= 0),
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (hotel_id, name),
  UNIQUE (hotel_id, id)
);

CREATE TABLE booking_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id uuid NOT NULL,
  booking_id uuid NOT NULL,
  -- Пусто у «Позднего выезда»: его сумму вводит сотрудник.
  service_id uuid,
  name text NOT NULL,
  price numeric(12, 2) NOT NULL CHECK (price >= 0),
  quantity int NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  created_by uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  idempotency_key uuid NOT NULL,
  voided_by uuid REFERENCES users (id) ON DELETE RESTRICT,
  voided_at timestamptz,
  void_reason text,
  UNIQUE (hotel_id, idempotency_key),
  FOREIGN KEY (hotel_id, booking_id) REFERENCES bookings (hotel_id, id),
  FOREIGN KEY (hotel_id, service_id) REFERENCES services (hotel_id, id),
  CHECK (num_nulls(voided_by, voided_at, void_reason) IN (0, 3))
);
CREATE INDEX booking_services_booking_idx ON booking_services (hotel_id, booking_id);
CREATE INDEX booking_services_created_idx ON booking_services (hotel_id, created_at);

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id uuid NOT NULL,
  booking_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('payment', 'refund')),
  method text NOT NULL CHECK (method IN ('cash', 'card', 'transfer')),
  amount numeric(12, 2) NOT NULL CHECK (amount > 0),
  created_by uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  idempotency_key uuid NOT NULL,
  voided_by uuid REFERENCES users (id) ON DELETE RESTRICT,
  voided_at timestamptz,
  void_reason text,
  UNIQUE (hotel_id, idempotency_key),
  FOREIGN KEY (hotel_id, booking_id) REFERENCES bookings (hotel_id, id),
  CHECK (num_nulls(voided_by, voided_at, void_reason) IN (0, 3))
);
CREATE INDEX payments_booking_idx ON payments (hotel_id, booking_id);
CREATE INDEX payments_created_idx ON payments (hotel_id, created_at);

-- Единственное место, где считается счёт (ТЗ, 5.7).
CREATE VIEW booking_bills AS
SELECT b.id AS booking_id, b.hotel_id, s.stay, v.services, p.paid,
  s.stay + v.services AS charged, s.stay + v.services - p.paid AS balance
FROM bookings b
CROSS JOIN LATERAL (
  SELECT CASE WHEN b.status IN ('cancelled', 'no_show') THEN b.retention
    ELSE coalesce(sum(r.price * (upper(r.period) - lower(r.period))), 0) END AS stay
  FROM room_periods r WHERE r.hotel_id = b.hotel_id AND r.booking_id = b.id
) s
CROSS JOIN LATERAL (
  SELECT coalesce(sum(l.price * l.quantity), 0) AS services
  FROM booking_services l
  WHERE l.hotel_id = b.hotel_id AND l.booking_id = b.id AND l.voided_at IS NULL
) v
CROSS JOIN LATERAL (
  SELECT coalesce(sum(CASE m.kind WHEN 'payment' THEN m.amount ELSE -m.amount END), 0) AS paid
  FROM payments m
  WHERE m.hotel_id = b.hotel_id AND m.booking_id = b.id AND m.voided_at IS NULL
) p;

-- Down Migration
DROP VIEW booking_bills;
DROP TABLE payments, booking_services, services;
ALTER TABLE bookings DROP COLUMN retention;
ALTER TABLE room_types DROP COLUMN description;

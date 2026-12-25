-- Up Migration
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE room_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id uuid NOT NULL REFERENCES hotels (id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  capacity int NOT NULL CHECK (capacity BETWEEN 1 AND 20),
  price numeric(12, 2) NOT NULL CHECK (price >= 0),
  UNIQUE (hotel_id, name),
  UNIQUE (hotel_id, id)
);

CREATE TABLE rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id uuid NOT NULL,
  type_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 20),
  floor int,
  is_clean boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (hotel_id, name),
  UNIQUE (hotel_id, id),
  -- Составные связи не дают смешать данные двух гостиниц.
  FOREIGN KEY (hotel_id, type_id) REFERENCES room_types (hotel_id, id)
);
CREATE INDEX rooms_type_idx ON rooms (hotel_id, type_id);

CREATE TABLE guests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id uuid NOT NULL REFERENCES hotels (id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  -- Не уникален: один номер бывает у всей семьи.
  phone text NOT NULL CHECK (phone ~ '^\+[1-9][0-9]{8,14}$'),
  note text CHECK (char_length(note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hotel_id, id)
);
CREATE INDEX guests_phone_idx ON guests (hotel_id, phone);

CREATE TABLE bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id uuid NOT NULL,
  number bigint GENERATED ALWAYS AS IDENTITY (START WITH 1001) UNIQUE,
  guest_id uuid NOT NULL,
  guests_count int NOT NULL CHECK (guests_count BETWEEN 1 AND 20),
  status text NOT NULL DEFAULT 'booked' CHECK (status IN (
    'booked', 'checked_in', 'checked_out', 'cancelled', 'no_show'
  )),
  comment text CHECK (char_length(comment) <= 500),
  cancel_reason text,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  created_by uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  idempotency_key uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hotel_id, idempotency_key),
  UNIQUE (hotel_id, id),
  FOREIGN KEY (hotel_id, guest_id) REFERENCES guests (hotel_id, id),
  CHECK (status <> 'cancelled' OR cancel_reason IS NOT NULL)
);
CREATE INDEX bookings_guest_idx ON bookings (hotel_id, guest_id);
CREATE INDEX bookings_status_idx ON bookings (hotel_id, status);

CREATE TABLE room_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id uuid NOT NULL,
  room_id uuid NOT NULL,
  -- День выезда не входит, поэтому выезд и заезд в один день не пересекаются.
  period daterange NOT NULL CHECK (
    NOT isempty(period) AND lower(period) IS NOT NULL AND upper(period) IS NOT NULL
  ),
  kind text NOT NULL CHECK (kind IN ('stay', 'repair')),
  booking_id uuid,
  price numeric(12, 2) CHECK (price >= 0),
  reason text,
  -- Снимается при отмене, незаезде, выселении и окончании ремонта.
  holds_room boolean NOT NULL DEFAULT true,
  FOREIGN KEY (hotel_id, room_id) REFERENCES rooms (hotel_id, id),
  FOREIGN KEY (hotel_id, booking_id) REFERENCES bookings (hotel_id, id),
  CHECK (
    (kind = 'stay' AND booking_id IS NOT NULL AND price IS NOT NULL)
    OR (kind = 'repair' AND booking_id IS NULL AND price IS NULL AND reason IS NOT NULL)
  ),
  -- Двойное бронирование и бронь поверх ремонта запрещает сама база.
  CONSTRAINT room_periods_no_overlap
    EXCLUDE USING gist (room_id WITH =, period WITH &&) WHERE (holds_room)
);
CREATE INDEX room_periods_booking_idx ON room_periods (hotel_id, booking_id);
CREATE INDEX room_periods_hotel_idx ON room_periods USING gist (hotel_id, period);

-- Down Migration
DROP TABLE room_periods, bookings, guests, rooms, room_types;

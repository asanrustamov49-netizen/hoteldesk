-- Up Migration
-- Заявка гостя с сайта. Номер она не занимает: бронь создаёт ресепшен.
CREATE TABLE booking_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hotel_id uuid NOT NULL REFERENCES hotels (id) ON DELETE RESTRICT,
  number bigint GENERATED ALWAYS AS IDENTITY (START WITH 101) UNIQUE,
  type_id uuid NOT NULL,
  arrival date NOT NULL,
  departure date NOT NULL,
  guests_count int NOT NULL CHECK (guests_count BETWEEN 1 AND 20),
  -- Цена ночи, которую видел гость. По ней и создаётся бронь.
  price numeric(12, 2) NOT NULL CHECK (price >= 0),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  phone text NOT NULL CHECK (phone ~ '^\+[1-9][0-9]{8,14}$'),
  comment text CHECK (char_length(comment) <= 500),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'accepted', 'declined')),
  booking_id uuid,
  -- Только против потока заявок, через сутки стирается.
  ip text,
  idempotency_key uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hotel_id, idempotency_key),
  FOREIGN KEY (hotel_id, type_id) REFERENCES room_types (hotel_id, id),
  FOREIGN KEY (hotel_id, booking_id) REFERENCES bookings (hotel_id, id),
  CHECK (departure > arrival),
  CHECK ((status = 'accepted') = (booking_id IS NOT NULL))
);
CREATE INDEX booking_requests_status_idx ON booking_requests (hotel_id, status, created_at);
CREATE INDEX booking_requests_type_idx ON booking_requests (hotel_id, type_id);
CREATE INDEX booking_requests_booking_idx ON booking_requests (hotel_id, booking_id);
CREATE INDEX booking_requests_ip_idx ON booking_requests (ip) WHERE ip IS NOT NULL;

-- Down Migration
DROP TABLE booking_requests;

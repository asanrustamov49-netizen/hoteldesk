-- Номера и брони демо-гостиниц. Даты отсчитываются от сегодняшнего дня.
INSERT INTO room_types (hotel_id, name, capacity, price)
SELECT h.id, t.name, t.capacity, t.price
FROM hotels h JOIN (VALUES
  ('archa', 'Стандарт', 2, 3200), ('archa', 'Комфорт', 2, 4500),
  ('archa', 'Семейный', 4, 6000), ('archa', 'Люкс', 3, 9000),
  ('tolkun', 'Стандарт', 2, 2800), ('tolkun', 'С видом на озеро', 3, 5200)
) t (slug, name, capacity, price) ON t.slug = h.slug
ON CONFLICT DO NOTHING;

INSERT INTO rooms (hotel_id, type_id, name, floor, is_clean)
SELECT h.id, t.id, r.name, r.floor, r.is_clean
FROM hotels h JOIN (VALUES
  ('archa', 'Стандарт', '11', 1, true), ('archa', 'Стандарт', '12', 1, true),
  ('archa', 'Стандарт', '13', 1, false), ('archa', 'Стандарт', '14', 1, true),
  ('archa', 'Стандарт', '15', 1, true), ('archa', 'Стандарт', '16', 1, true),
  ('archa', 'Комфорт', '21', 2, true), ('archa', 'Комфорт', '22', 2, false),
  ('archa', 'Комфорт', '23', 2, true), ('archa', 'Семейный', '31', 3, true),
  ('archa', 'Семейный', '32', 3, true), ('archa', 'Люкс', '41', 4, true),
  ('tolkun', 'Стандарт', '1', 1, true), ('tolkun', 'Стандарт', '2', 1, true),
  ('tolkun', 'Стандарт', '3', 1, true), ('tolkun', 'Стандарт', '4', 1, false),
  ('tolkun', 'С видом на озеро', '5', 2, true), ('tolkun', 'С видом на озеро', '6', 2, true),
  ('tolkun', 'С видом на озеро', '7', 2, true), ('tolkun', 'С видом на озеро', '8', 2, true)
) r (slug, type, name, floor, is_clean) ON r.slug = h.slug
JOIN room_types t ON t.hotel_id = h.id AND t.name = r.type
ON CONFLICT DO NOTHING;

-- Номер, заезд и выезд в днях от сегодня, гость, статус, число гостей.
CREATE TEMP TABLE demo ON COMMIT DROP AS
SELECT gen_random_uuid() AS booking_id, gen_random_uuid() AS guest_id,
  row_number() OVER () AS n, h.id AS hotel_id, r.id AS room_id, t.price, d.*
FROM (VALUES
  ('archa', '11', -1, 2, 'Токтогулова Асель', 'checked_in', 2),
  ('archa', '11', 3, 6, 'Ким Виктор', 'booked', 1),
  ('archa', '12', -3, 0, 'Касымов Данияр', 'checked_in', 1),
  ('archa', '12', 0, 3, 'Петрова Мария', 'booked', 2),
  ('archa', '13', -4, -1, 'Садыков Эрлан', 'checked_out', 1),
  ('archa', '13', 1, 4, 'Иманов Тимур', 'booked', 2),
  ('archa', '14', 0, 2, 'Абдраимова Нургуль', 'booked', 1),
  ('archa', '16', -2, 5, 'Омуров Бакыт', 'checked_in', 2),
  ('archa', '21', -1, 0, 'Смирнова Ольга', 'checked_in', 1),
  ('archa', '21', 2, 7, 'Акматов Санжар', 'booked', 2),
  ('archa', '22', 0, 5, 'Жээнбеков Улан', 'booked', 2),
  ('archa', '23', -4, 1, 'Юсупов Рустам', 'checked_in', 2),
  ('archa', '31', 1, 8, 'Ли Анна', 'booked', 4),
  ('archa', '32', -3, -1, 'Исаева Гульмира', 'checked_out', 3),
  ('archa', '41', -2, 1, 'Нурматов Кубат', 'checked_in', 2),
  ('archa', '41', 4, 7, 'Маматова Жибек', 'booked', 2),
  ('tolkun', '1', -1, 3, 'Белов Андрей', 'checked_in', 2),
  ('tolkun', '3', 0, 4, 'Сыдыкова Айпери', 'booked', 1),
  ('tolkun', '4', -5, -1, 'Ткаченко Игорь', 'checked_out', 2),
  ('tolkun', '5', -2, 0, 'Осмонова Чолпон', 'checked_in', 3),
  ('tolkun', '7', 2, 9, 'Абдыкадыров Нур', 'booked', 3)
) d (slug, room, starts, ends, name, status, people)
JOIN hotels h ON h.slug = d.slug
JOIN rooms r ON r.hotel_id = h.id AND r.name = d.room
JOIN room_types t ON t.id = r.type_id
WHERE NOT EXISTS (SELECT 1 FROM bookings b WHERE b.hotel_id = h.id);

INSERT INTO guests (id, hotel_id, name, phone)
SELECT guest_id, hotel_id, name, '+996000' || lpad(n::text, 6, '0') FROM demo;

INSERT INTO bookings (id, hotel_id, guest_id, guests_count, status, created_by,
  idempotency_key, checked_in_at, checked_out_at)
SELECT booking_id, hotel_id, guest_id, people, status,
  (SELECT id FROM users WHERE demo_role = 'admin'), gen_random_uuid(),
  CASE WHEN status <> 'booked' THEN now() + make_interval(days => starts) END,
  CASE WHEN status = 'checked_out' THEN now() + make_interval(days => ends) END
FROM demo ORDER BY n;

INSERT INTO room_periods (hotel_id, room_id, period, kind, booking_id, price, holds_room)
SELECT hotel_id, room_id,
  daterange((now() AT TIME ZONE 'Asia/Bishkek')::date + starts,
            (now() AT TIME ZONE 'Asia/Bishkek')::date + ends),
  'stay', booking_id, price, status IN ('booked', 'checked_in')
FROM demo;

INSERT INTO room_periods (hotel_id, room_id, period, kind, reason)
SELECT h.id, r.id,
  daterange((now() AT TIME ZONE 'Asia/Bishkek')::date - 1,
            (now() AT TIME ZONE 'Asia/Bishkek')::date + 2), 'repair', 'Чиним душ'
FROM hotels h JOIN rooms r ON r.hotel_id = h.id AND r.name = '15'
WHERE h.slug = 'archa' AND EXISTS (SELECT 1 FROM demo);

-- Номера и брони демо-гостиниц. Даты отсчитываются от сегодняшнего дня.
INSERT INTO room_types (hotel_id, name, capacity, price, description)
SELECT h.id, t.name, t.capacity, t.price, t.description
FROM hotels h JOIN (VALUES
  ('archa', 'Стандарт', 2, 3200, 'Одна большая кровать или две отдельные, душ'),
  ('archa', 'Комфорт', 2, 4500, 'Просторнее стандарта, рабочий стол и балкон'),
  ('archa', 'Семейный', 4, 6000, 'Две комнаты, можно поставить детскую кровать'),
  ('archa', 'Люкс', 3, 9000, 'Гостиная, спальня и ванна, верхний этаж'),
  ('tolkun', 'Стандарт', 2, 2800, 'Окна во двор, душ'),
  ('tolkun', 'С видом на озеро', 3, 5200, 'Балкон на Иссык-Куль')
) t (slug, name, capacity, price, description) ON t.slug = h.slug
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

INSERT INTO services (hotel_id, name, price)
SELECT h.id, s.name, s.price
FROM hotels h CROSS JOIN (VALUES
  ('Завтрак', 350), ('Трансфер из аэропорта', 1500), ('Стирка', 400), ('Парковка, сутки', 200)
) s (name, price)
WHERE h.slug IN ('archa', 'tolkun')
ON CONFLICT DO NOTHING;

-- Номер, заезд и выезд в днях от сегодня, гость, статус, число гостей,
-- завтраки и оплачено (NULL — весь счёт).
CREATE TEMP TABLE demo ON COMMIT DROP AS
SELECT gen_random_uuid() AS booking_id, row_number() OVER () AS n,
  h.id AS hotel_id, r.id AS room_id, t.price, d.*,
  now() + make_interval(days => least(d.starts, 0)) - interval '1 hour' AS moment
FROM (VALUES
  ('archa', '11', -26, -23, 'Токтогулова Асель', 'checked_out', 2, 6, NULL),
  ('archa', '41', -24, -20, 'Маматова Жибек', 'checked_out', 2, 8, NULL),
  ('archa', '16', -21, -17, 'Юсупов Рустам', 'checked_out', 1, 0, NULL),
  ('archa', '22', -18, -14, 'Орлова Елена', 'checked_out', 2, 4, NULL),
  ('archa', '31', -15, -10, 'Ли Анна', 'checked_out', 4, 12, NULL),
  ('archa', '12', -12, -9, 'Токтогулова Асель', 'checked_out', 2, 0, NULL),
  ('archa', '14', -11, -6, 'Ким Виктор', 'checked_out', 1, 5, NULL),
  ('archa', '23', -10, -7, 'Омуров Бакыт', 'checked_out', 2, 0, NULL),
  ('archa', '21', -8, -5, 'Садыков Эрлан', 'checked_out', 1, 3, NULL),
  ('archa', '32', -7, -5, 'Белова Ирина', 'cancelled', 3, 0, 0),
  ('archa', '14', -5, -3, 'Турдубаев Азат', 'no_show', 1, 0, 0),
  ('archa', '13', -4, -1, 'Садыков Эрлан', 'checked_out', 1, 3, NULL),
  ('archa', '32', -3, -1, 'Исаева Гульмира', 'checked_out', 3, 0, 9000),
  ('archa', '11', -1, 2, 'Токтогулова Асель', 'checked_in', 2, 6, 5000),
  ('archa', '12', -3, 0, 'Касымов Данияр', 'checked_in', 1, 3, NULL),
  ('archa', '16', -2, 5, 'Омуров Бакыт', 'checked_in', 2, 0, NULL),
  ('archa', '21', -1, 0, 'Смирнова Ольга', 'checked_in', 1, 1, 3050),
  ('archa', '23', -4, 1, 'Юсупов Рустам', 'checked_in', 2, 0, NULL),
  ('archa', '41', -2, 1, 'Нурматов Кубат', 'checked_in', 2, 4, NULL),
  ('archa', '12', 0, 3, 'Петрова Мария', 'booked', 2, 0, 0),
  ('archa', '14', 0, 2, 'Абдраимова Нургуль', 'booked', 1, 0, 3200),
  ('archa', '22', 0, 5, 'Жээнбеков Улан', 'booked', 2, 0, 0),
  ('archa', '13', 1, 4, 'Иманов Тимур', 'booked', 2, 0, 0),
  ('archa', '31', 1, 8, 'Ли Анна', 'booked', 4, 0, 10000),
  ('archa', '21', 2, 7, 'Акматов Санжар', 'booked', 2, 0, 0),
  ('archa', '11', 3, 6, 'Ким Виктор', 'booked', 1, 0, 0),
  ('archa', '41', 4, 7, 'Маматова Жибек', 'booked', 2, 0, 9000),
  ('archa', '23', 5, 9, 'Орлова Елена', 'booked', 2, 0, 0),
  ('archa', '32', 6, 9, 'Белова Ирина', 'booked', 3, 0, 0),
  ('tolkun', '5', -20, -13, 'Абдыкадыров Нур', 'checked_out', 3, 10, NULL),
  ('tolkun', '2', -16, -12, 'Белов Андрей', 'checked_out', 2, 0, NULL),
  ('tolkun', '8', -9, -4, 'Осмонова Чолпон', 'checked_out', 2, 8, NULL),
  ('tolkun', '4', -5, -1, 'Ткаченко Игорь', 'checked_out', 2, 0, NULL),
  ('tolkun', '1', -1, 3, 'Белов Андрей', 'checked_in', 2, 0, 5600),
  ('tolkun', '5', -2, 0, 'Осмонова Чолпон', 'checked_in', 3, 4, NULL),
  ('tolkun', '3', 0, 4, 'Сыдыкова Айпери', 'booked', 1, 0, 0),
  ('tolkun', '7', 2, 9, 'Абдыкадыров Нур', 'booked', 3, 0, 10000),
  ('tolkun', '2', 4, 6, 'Ткаченко Игорь', 'booked', 2, 0, 0)
) d (slug, room, starts, ends, name, status, people, breakfasts, paid)
JOIN hotels h ON h.slug = d.slug
JOIN rooms r ON r.hotel_id = h.id AND r.name = d.room
JOIN room_types t ON t.id = r.type_id
WHERE NOT EXISTS (SELECT 1 FROM bookings b WHERE b.hotel_id = h.id);

-- Постоянный гость — одна карточка на все его приезды.
INSERT INTO guests (hotel_id, name, phone)
SELECT hotel_id, name, '+996000' || lpad(min(n)::text, 6, '0')
FROM demo GROUP BY hotel_id, name;

INSERT INTO bookings (id, hotel_id, guest_id, guests_count, status, created_by,
  idempotency_key, checked_in_at, checked_out_at, cancel_reason, created_at)
SELECT d.booking_id, d.hotel_id, g.id, d.people, d.status,
  (SELECT id FROM users WHERE demo_role = 'admin'), gen_random_uuid(),
  CASE WHEN d.status IN ('checked_in', 'checked_out') THEN d.moment END,
  CASE WHEN d.status = 'checked_out' THEN now() + make_interval(days => d.ends) END,
  CASE d.status WHEN 'cancelled' THEN 'Изменились планы'
    WHEN 'no_show' THEN 'Гость не приехал' END,
  d.moment - interval '2 days'
FROM demo d JOIN guests g ON g.hotel_id = d.hotel_id AND g.name = d.name
ORDER BY d.n;

INSERT INTO room_periods (hotel_id, room_id, period, kind, booking_id, price, holds_room)
SELECT hotel_id, room_id,
  daterange((now() AT TIME ZONE 'Asia/Bishkek')::date + starts,
            (now() AT TIME ZONE 'Asia/Bishkek')::date + ends),
  'stay', booking_id, price, status IN ('booked', 'checked_in')
FROM demo;

INSERT INTO booking_services (hotel_id, booking_id, service_id, name, price, quantity,
  created_by, created_at, idempotency_key)
SELECT d.hotel_id, d.booking_id, s.id, s.name, s.price, d.breakfasts,
  (SELECT id FROM users WHERE demo_role = 'reception'), d.moment, gen_random_uuid()
FROM demo d JOIN services s ON s.hotel_id = d.hotel_id AND s.name = 'Завтрак'
WHERE d.breakfasts > 0;

INSERT INTO payments (hotel_id, booking_id, kind, method, amount, created_by,
  created_at, idempotency_key)
SELECT d.hotel_id, d.booking_id, 'payment',
  (ARRAY['cash', 'card', 'transfer'])[1 + d.n % 3], coalesce(d.paid, f.charged),
  (SELECT id FROM users WHERE demo_role = 'reception'), d.moment, gen_random_uuid()
FROM demo d JOIN booking_bills f ON f.booking_id = d.booking_id
WHERE coalesce(d.paid, f.charged) > 0;

INSERT INTO audit_log (hotel_id, user_id, action, entity_id, created_at)
SELECT d.hotel_id, u.id, a.action, d.booking_id::text, a.at
FROM demo d
JOIN users u ON u.demo_role = 'reception'
CROSS JOIN LATERAL (VALUES
  ('booking.create', d.moment - interval '2 days', true),
  ('booking.checkIn', d.moment, d.status IN ('checked_in', 'checked_out')),
  ('booking.cancel', d.moment, d.status = 'cancelled'),
  ('booking.noShow', d.moment + interval '1 day', d.status = 'no_show'),
  ('booking.checkOut', now() + make_interval(days => d.ends), d.status = 'checked_out')
) a (action, at, happened)
WHERE a.happened ORDER BY a.at;

INSERT INTO room_periods (hotel_id, room_id, period, kind, reason)
SELECT h.id, r.id,
  daterange((now() AT TIME ZONE 'Asia/Bishkek')::date - 1,
            (now() AT TIME ZONE 'Asia/Bishkek')::date + 2), 'repair', 'Чиним душ'
FROM hotels h JOIN rooms r ON r.hotel_id = h.id AND r.name = '15'
WHERE h.slug = 'archa' AND EXISTS (SELECT 1 FROM demo);

-- Заявки с сайта, на которые ещё не ответили.
INSERT INTO booking_requests (hotel_id, type_id, arrival, departure, guests_count, price,
  name, phone, comment, idempotency_key, created_at)
SELECT h.id, t.id, (now() AT TIME ZONE 'Asia/Bishkek')::date + q.starts,
  (now() AT TIME ZONE 'Asia/Bishkek')::date + q.ends, q.people, t.price,
  q.name, q.phone, q.comment, gen_random_uuid(), now() - q.ago
FROM (VALUES
  ('archa', 'Комфорт', 2, 5, 2, 'Каримова Айжан', '+996000000101',
    'Приедем поздно вечером, около 23:00', interval '40 minutes'),
  ('archa', 'Семейный', 10, 13, 4, 'Данилов Пётр', '+996000000102', NULL, interval '3 hours'),
  ('tolkun', 'С видом на озеро', 3, 6, 2, 'Асанова Бегимай', '+996000000103',
    'Можно номер повыше?', interval '1 hour')
) q (slug, type, starts, ends, people, name, phone, comment, ago)
JOIN hotels h ON h.slug = q.slug
JOIN room_types t ON t.hotel_id = h.id AND t.name = q.type
WHERE NOT EXISTS (SELECT 1 FROM booking_requests r WHERE r.hotel_id = h.id);

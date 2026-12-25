-- Стирает работу посетителей. Только в демо-гостиницах, остальные не трогает.
SELECT 1 FROM hotels WHERE slug IN ('archa', 'tolkun') ORDER BY id FOR UPDATE;

DELETE FROM booking_requests WHERE hotel_id IN (SELECT id FROM hotels WHERE slug IN ('archa', 'tolkun'));
DELETE FROM payments WHERE hotel_id IN (SELECT id FROM hotels WHERE slug IN ('archa', 'tolkun'));
DELETE FROM booking_services WHERE hotel_id IN (SELECT id FROM hotels WHERE slug IN ('archa', 'tolkun'));
DELETE FROM room_periods WHERE hotel_id IN (SELECT id FROM hotels WHERE slug IN ('archa', 'tolkun'));
DELETE FROM bookings WHERE hotel_id IN (SELECT id FROM hotels WHERE slug IN ('archa', 'tolkun'));
DELETE FROM guests WHERE hotel_id IN (SELECT id FROM hotels WHERE slug IN ('archa', 'tolkun'));
DELETE FROM services WHERE hotel_id IN (SELECT id FROM hotels WHERE slug IN ('archa', 'tolkun'));
DELETE FROM rooms WHERE hotel_id IN (SELECT id FROM hotels WHERE slug IN ('archa', 'tolkun'));
DELETE FROM room_types WHERE hotel_id IN (SELECT id FROM hotels WHERE slug IN ('archa', 'tolkun'));
DELETE FROM audit_log WHERE hotel_id IN (SELECT id FROM hotels WHERE slug IN ('archa', 'tolkun'));

-- Доступ демо-сотрудников demo.sql выдаст заново, только к двум гостиницам.
DELETE FROM hotel_members WHERE user_id IN (SELECT id FROM users WHERE demo_role IS NOT NULL);

UPDATE hotels h SET name = d.name, city = d.city, address = d.address, phone = NULL,
  check_in_time = '14:00', check_out_time = '12:00'
FROM (VALUES
  ('archa', 'Арча', 'Бишкек', 'Центр города, демо-адрес'),
  ('tolkun', 'Толкун', 'Чолпон-Ата', 'Берег Иссык-Куля, демо-адрес')
) d (slug, name, city, address) WHERE d.slug = h.slug;

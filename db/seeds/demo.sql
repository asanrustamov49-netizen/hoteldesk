-- Вымышленные гостиницы и демо-сотрудники. Повторный запуск ничего не портит.
INSERT INTO hotels (slug, name, city, address) VALUES
  ('archa', 'Арча', 'Бишкек', 'Центр города, демо-адрес'),
  ('tolkun', 'Толкун', 'Чолпон-Ата', 'Берег Иссык-Куля, демо-адрес')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO users (name, demo_role) VALUES
  ('Айгуль Демо', 'admin'),
  ('Нурлан Демо', 'reception')
ON CONFLICT (demo_role) DO NOTHING;

-- Администратор видит обе демо-гостиницы, ресепшен — только «Арчу».
-- Других гостиниц той же базы демо-сотрудники видеть не должны никогда.
INSERT INTO hotel_members (user_id, hotel_id, role)
SELECT u.id, h.id, u.demo_role
FROM users u CROSS JOIN hotels h
WHERE (u.demo_role = 'admin' AND h.slug IN ('archa', 'tolkun'))
   OR (u.demo_role = 'reception' AND h.slug = 'archa')
ON CONFLICT DO NOTHING;

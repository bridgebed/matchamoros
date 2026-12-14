-- Catálogo inicial de atributos. Agregar uno nuevo = agregar una fila.
insert into public.attribute_definitions (key, label, attribute_group, type, options, icon, sort_order) values
  ('pet_friendly',      'Pet friendly',              'amenidades', 'boolean', null, 'paw',        10),
  ('board_games',       'Juegos de mesa',            'amenidades', 'boolean', null, 'dice',       20),
  ('wifi',              'Wifi',                      'amenidades', 'boolean', null, 'wifi',       30),
  ('power_outlets',     'Enchufes',                  'amenidades', 'boolean', null, 'plug',       40),
  ('terrace',           'Terraza',                   'amenidades', 'boolean', null, 'sun',        50),
  ('parking',           'Estacionamiento',           'amenidades', 'boolean', null, 'car',        60),
  ('wheelchair_access', 'Accesible en silla de ruedas', 'amenidades', 'boolean', null, 'wheelchair', 70),
  ('card_payment',      'Acepta tarjeta',            'pago',       'boolean', null, 'card',       80),
  ('noise_level',       'Nivel de ruido',            'ambiente',   'enum', '["tranquilo","moderado","animado"]', 'volume', 90),
  ('good_for_work',     'Bueno para trabajar',       'ambiente',   'boolean', null, 'laptop',    100)
on conflict (key) do nothing;

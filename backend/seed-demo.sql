-- Idempotent realistic demo dataset for Ticketebi local development.
-- Usage: docker exec -i ticket-platform-db psql -U postgres -d tickets < backend/seed-demo.sql

BEGIN;

-- 1. Soft-delete legacy test placeholder events so the public catalog stays clean
UPDATE events
SET deleted = true
WHERE title IN ('bad event', 'for testing orders', 'test event', 'drift', 'testevent');

-- 2. Ensure a clean demo organizer exists (uses existing organizer1 if present)
INSERT INTO users (username, email, password, enabled, auth_provider, created_at, role)
SELECT 'tbilisi_live', 'events@ticketebi.ge', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', true, 'LOCAL', NOW(), 'ORGANIZER'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'tbilisi_live');

-- 3. Upsert clean, realistic categories
INSERT INTO categories (name) VALUES
  ('Concert'),
  ('Electronic'),
  ('Jazz'),
  ('Conference'),
  ('Comedy'),
  ('Festival')
ON CONFLICT (name) DO NOTHING;

-- 4. Upsert realistic Georgian venues with accurate coordinates
INSERT INTO locations (name, address, city, latitude, longitude) VALUES
  ('Bassiani Arena', '2 Akaki Tsereteli Ave', 'Tbilisi', 41.7235, 44.7897),
  ('Tbilisi Concert Hall', '1 Melikishvili Ave', 'Tbilisi', 41.7099, 44.7851),
  ('Batumi Tennis Club Pavilion', '12 Ninoshvili St', 'Batumi', 41.6512, 41.6305),
  ('Fabrika Courtyard', '8 Egnate Ninoshvili St', 'Tbilisi', 41.7094, 44.8031),
  ('Marjanishvili Theater', '8 Kote Marjanishvili St', 'Tbilisi', 41.7077, 44.7966),
  ('Lisi Wonderland', 'Lisi Lake Open Air Grounds', 'Tbilisi', 41.7448, 44.7369)
ON CONFLICT (name) DO UPDATE SET
  address = EXCLUDED.address,
  city = EXCLUDED.city,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude;

-- 5. Insert 6 realistic upcoming events (idempotent by title)
WITH org AS (
  SELECT COALESCE(
    (SELECT id FROM users WHERE username = 'organizer1' LIMIT 1),
    (SELECT id FROM users WHERE username = 'tbilisi_live' LIMIT 1)
  ) AS id
)
INSERT INTO events (title, description, created_at, date, organizer_id, location_id, thumbnail_url, deleted)
SELECT
  v.title,
  v.description,
  NOW() - (v.offset_days || ' days')::interval,
  v.event_date,
  org.id,
  loc.id,
  v.thumbnail_url,
  false
FROM org
CROSS JOIN (
  VALUES
    (
      'Tbilisi Electronic Night: Winter Showcase',
      'An extended late-night electronic program bringing together Georgian resident selectors and guest live hardware acts across two rooms. Precision sound design, custom architectural lighting, and zero-flash dancefloor policy. Doors open at 23:00; valid photo ID required at entry.',
      TIMESTAMP '2027-01-23 23:00:00',
      'Bassiani Arena',
      '/events/demo/electronic-showcase.jpg',
      6
    ),
    (
      'Georgian Philharmonic: Rachmaninoff & Modern Works',
      'The Georgian Philharmonic Orchestra returns to Tbilisi Concert Hall for an evening pairing Rachmaninoff''s Piano Concerto No. 2 with contemporary symphonic commissions by Georgian composers. Conducted by Nikoloz Rachveli with guest soloist Sandro Gegechkori.',
      TIMESTAMP '2027-02-06 19:30:00',
      'Tbilisi Concert Hall',
      '/events/demo/symphony-orchestra.jpg',
      5
    ),
    (
      'Black Sea Jazz & Soul Sessions',
      'Three nights of live acoustic jazz, neo-soul, and brass ensembles by the Batumi waterfront. Featuring international headliners alongside Tbilisi''s finest jazz quartets under open twilight skies. Food and wine pavilions open two hours prior to the main set.',
      TIMESTAMP '2027-03-19 20:00:00',
      'Batumi Tennis Club Pavilion',
      '/events/demo/black-sea-jazz.jpg',
      4
    ),
    (
      'Caucasus Design & Engineering Summit',
      'A full-day independent conference for product designers, software engineers, and founders across the region. Twelve practical talks, live typography workshops, portfolio reviews, and an evening courtyard mixer at Fabrika Tbilisi.',
      TIMESTAMP '2027-02-20 10:00:00',
      'Fabrika Courtyard',
      '/events/demo/tech-design-summit.jpg',
      3
    ),
    (
      'Tbilisi Stand-Up Comedy Gala',
      'Six standout comedians take the historic Marjanishvili stage for a sharp, fast-paced evening of English and Georgian stand-up comedy. Expect brand-new hour excerpts, crowd work, and surprise guest appearances.',
      TIMESTAMP '2027-01-30 20:30:00',
      'Marjanishvili Theater',
      '/events/demo/comedy-gala.jpg',
      2
    ),
    (
      'Lisi Open Air: Indie & Alternative Festival',
      'Full-day hillside music festival overlooking Tbilisi with eight live bands, independent record fair, local craft kitchens, and sunset sets through midnight. Shuttle buses run every 15 minutes from Delisi Metro.',
      TIMESTAMP '2027-04-17 16:00:00',
      'Lisi Wonderland',
      '/events/demo/indie-rock-festival.jpg',
      1
    )
) AS v(title, description, event_date, loc_name, thumbnail_url, offset_days)
JOIN locations loc ON loc.name = v.loc_name
WHERE NOT EXISTS (
  SELECT 1 FROM events e WHERE e.title = v.title AND e.deleted = false
);

-- 6. Link events to categories
INSERT INTO event_categories (event_id, category_id)
SELECT e.id, c.id
FROM (
  VALUES
    ('Tbilisi Electronic Night: Winter Showcase', 'Electronic'),
    ('Tbilisi Electronic Night: Winter Showcase', 'Concert'),
    ('Georgian Philharmonic: Rachmaninoff & Modern Works', 'Concert'),
    ('Black Sea Jazz & Soul Sessions', 'Jazz'),
    ('Black Sea Jazz & Soul Sessions', 'Festival'),
    ('Caucasus Design & Engineering Summit', 'Conference'),
    ('Tbilisi Stand-Up Comedy Gala', 'Comedy'),
    ('Lisi Open Air: Indie & Alternative Festival', 'Festival'),
    ('Lisi Open Air: Indie & Alternative Festival', 'Concert')
) AS m(event_title, cat_name)
JOIN events e ON e.title = m.event_title AND e.deleted = false
JOIN categories c ON c.name = m.cat_name
ON CONFLICT DO NOTHING;

-- 7. Seed realistic multi-tier ticket types for each event (only if event has no ticket types yet)
INSERT INTO ticket_types (event_id, name, description, price, quantity_total, quantity_reserved, quantity_sold, max_purchase, sale_start_time, sale_end_time)
SELECT
  e.id,
  t.name,
  t.description,
  t.price,
  t.qty_total,
  0,
  t.qty_sold,
  t.max_purchase,
  TIMESTAMP '2026-01-01 00:00:00',
  e.date
FROM (
  VALUES
    ('Tbilisi Electronic Night: Winter Showcase', 'First Release', 'Limited early-entry floor access before 01:00', 45.00, 150, 128, 4),
    ('Tbilisi Electronic Night: Winter Showcase', 'General Admission', 'Full all-night access to Main Room & Horoom', 65.00, 400, 210, 6),
    ('Tbilisi Electronic Night: Winter Showcase', 'Backstage Balcony', 'Priority entry + elevated balcony bar access', 120.00, 60, 24, 4),

    ('Georgian Philharmonic: Rachmaninoff & Modern Works', 'Balcony Seating', 'Upper-tier acoustic seating with clear stage sightlines', 40.00, 200, 95, 6),
    ('Georgian Philharmonic: Rachmaninoff & Modern Works', 'Orchestra Parterre', 'Main floor reserved acoustic zone', 85.00, 260, 180, 6),
    ('Georgian Philharmonic: Rachmaninoff & Modern Works', 'VIP Box', 'Front-tier box seat with intermission reception', 160.00, 40, 18, 4),

    ('Black Sea Jazz & Soul Sessions', 'Single Evening Pass', 'General lawn & pavilion entry for the main evening', 75.00, 350, 140, 6),
    ('Black Sea Jazz & Soul Sessions', '3-Day Festival Pass', 'Full weekend admission to all stages and late jam sessions', 180.00, 200, 88, 4),
    ('Black Sea Jazz & Soul Sessions', 'Front-Row Table Seat', 'Reserved seaside table seating with welcome drink', 260.00, 50, 32, 4),

    ('Caucasus Design & Engineering Summit', 'Student / Community', 'Full conference access for students and open-source contributors', 55.00, 80, 52, 2),
    ('Caucasus Design & Engineering Summit', 'Standard Conference Pass', 'All talks, lunch, coffee bar, and courtyard afterparty', 110.00, 250, 134, 5),
    ('Caucasus Design & Engineering Summit', 'Workshop + Summit Pass', 'Includes hands-on morning design systems workshop', 175.00, 60, 35, 3),

    ('Tbilisi Stand-Up Comedy Gala', 'Standard Seat', 'Main hall theater seating', 35.00, 220, 165, 6),
    ('Tbilisi Stand-Up Comedy Gala', 'Front Rows (A–D)', 'Closest seats to the stage — comedian interaction zone', 60.00, 70, 58, 4),

    ('Lisi Open Air: Indie & Alternative Festival', 'Early Bird Festival Ticket', 'Discounted full-day open-air pass', 50.00, 300, 300, 4),
    ('Lisi Open Air: Indie & Alternative Festival', 'General Admission', 'Full-day access to both stages & metro shuttle included', 75.00, 800, 310, 6),
    ('Lisi Open Air: Indie & Alternative Festival', 'VIP Terrace', 'Shaded stage-side lounge, express lane, and private bar', 145.00, 120, 42, 4)
) AS t(event_title, name, description, price, qty_total, qty_sold, max_purchase)
JOIN events e ON e.title = t.event_title AND e.deleted = false
WHERE NOT EXISTS (
  SELECT 1 FROM ticket_types existing WHERE existing.event_id = e.id AND existing.name = t.name
);

COMMIT;

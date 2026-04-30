INSERT INTO users (id, email, name, timezone, created_at, updated_at)
VALUES ('00000000-0000-0000-0000-000000000001', 'demo@smarttodo.local', 'Demo User', 'UTC', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

WITH seeded AS (
  SELECT
    gs,
    NOW() - ((random() * 30)::int || ' days')::interval AS created_ts,
    (ARRAY['general', 'work', 'personal', 'health', 'school', 'errands'])[1 + floor(random() * 6)::int] AS category_value,
    (ARRAY['high', 'medium', 'low'])[1 + floor(random() * 3)::int] AS priority_value,
    (1 + floor(random() * 5)::int) AS importance_value,
    (ARRAY['open', 'completed', 'snoozed'])[1 + floor(random() * 3)::int] AS status_value
  FROM generate_series(1, 30) AS gs
)
INSERT INTO tasks (
  id,
  user_id,
  title,
  category,
  notes,
  status,
  due_at,
  importance,
  effort,
  is_pinned,
  manual_priority,
  priority_score,
  priority_label,
  completed_at,
  snoozed_until,
  created_at,
  updated_at
)
SELECT
  gen_random_uuid(),
  '00000000-0000-0000-0000-000000000001',
  'Dummy task ' || gs,
  category_value,
  'Seeded sample task for dashboard visuals',
  status_value::"TaskStatus",
  created_ts + ((1 + floor(random() * 10)::int) || ' days')::interval,
  importance_value,
  (ARRAY['small', 'medium', 'large'])[1 + floor(random() * 3)::int]::"TaskEffort",
  (random() < 0.15),
  NULL,
  (20 + floor(random() * 80)::int),
  priority_value::"PriorityLabel",
  CASE
    WHEN status_value = 'completed' THEN created_ts + ((1 + floor(random() * 5)::int) || ' days')::interval
    ELSE NULL
  END,
  CASE
    WHEN status_value = 'snoozed' THEN created_ts + ((1 + floor(random() * 3)::int) || ' days')::interval
    ELSE NULL
  END,
  created_ts,
  NOW()
FROM seeded;

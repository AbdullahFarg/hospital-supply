-- Demo data: two hospitals (to test tenant isolation), 14 days of fake requests.
-- DEMO ONLY. All users have the password: demo1234
-- Refuses to run on a database that already has data.

DO $seed$
DECLARE
  h          bigint;
  h_no       int;
  keeper     bigint;
  dept_ids   bigint[];
  req_ids    bigint[];   -- requester per department, same order as dept_ids
  appr_ids   bigint[];   -- approver per department
  item_ids   bigint[];
  pw         text := crypt('demo1234', gen_salt('bf', 10));
  prefix     text;
  d          int;
  n          int;
  i          int;
  k          int;
  r          record;
  li         record;
  rid        bigint;
  t_created  timestamptz;
  t_decided  timestamptz;
  t_done     timestamptz;
  v_status   text;
  v_priority text;
  stock      int;
  give       int;
  any_short  boolean;
BEGIN
  IF EXISTS (SELECT 1 FROM hospitals) THEN
    RAISE EXCEPTION 'Database is not empty; seed aborted';
  END IF;

  PERFORM setseed(0.42);

  FOR h_no IN 1..2 LOOP
    prefix := CASE h_no WHEN 1 THEN '' ELSE 'b.' END;

    INSERT INTO hospitals (name_ar, name_en)
    VALUES (CASE h_no WHEN 1 THEN 'مستشفى النيل التخصصي' ELSE 'مستشفى الدلتا' END,
            CASE h_no WHEN 1 THEN 'Nile Specialized Hospital' ELSE 'Delta Hospital' END)
    RETURNING id INTO h;

    dept_ids := '{}'; req_ids := '{}'; appr_ids := '{}'; item_ids := '{}';

    FOR r IN SELECT * FROM (VALUES
        (1, 'er',      'الطوارئ',          'Emergency'),
        (2, 'icu',     'العناية المركزة',  'ICU'),
        (3, 'surgery', 'الجراحة',          'Surgery'),
        (4, 'inward',  'الباطنة',          'Internal Medicine')
      ) AS v(ord, code, ar, en) ORDER BY ord
    LOOP
      INSERT INTO departments (hospital_id, name_ar, name_en)
      VALUES (h, r.ar, r.en) RETURNING id INTO rid;
      dept_ids := dept_ids || rid;

      INSERT INTO users (hospital_id, department_id, username, password_hash, full_name, role)
      VALUES (h, dept_ids[r.ord], prefix || 'nurse.' || r.code, pw, 'Nurse ' || r.en, 'requester')
      RETURNING id INTO rid;
      req_ids := req_ids || rid;

      INSERT INTO users (hospital_id, department_id, username, password_hash, full_name, role)
      VALUES (h, dept_ids[r.ord], prefix || 'head.' || r.code, pw, 'Head of ' || r.en, 'approver')
      RETURNING id INTO rid;
      appr_ids := appr_ids || rid;
    END LOOP;

    INSERT INTO users (hospital_id, username, password_hash, full_name, role)
    VALUES (h, prefix || 'store', pw, 'Storekeeper', 'storekeeper') RETURNING id INTO keeper;

    INSERT INTO users (hospital_id, username, password_hash, full_name, role)
    VALUES (h, prefix || 'manager', pw, 'General Manager', 'manager');

    INSERT INTO users (hospital_id, username, password_hash, full_name, role)
    VALUES (h, prefix || 'admin', pw, 'Administrator', 'admin');

    -- opening: stock received 15 days ago. Low openings produce shortages.
    FOR r IN SELECT * FROM (VALUES
        (1,  'GLV-M',  'قفازات طبية مقاس M', 'Examination gloves M',  'box',    400, 60, NULL::int),
        (2,  'MSK-S',  'كمامات جراحية',      'Surgical masks',        'box',    300, 50, NULL),
        (3,  'SYR-5',  'سرنجة 5 مل',         'Syringe 5 ml',          'box',    250, 40, 400),
        (4,  'CAN-20', 'كانيولا 20G',        'IV cannula 20G',        'box',     45, 30, 300),
        (5,  'NS-500', 'محلول ملح 500 مل',   'Normal saline 500 ml',  'bottle', 500, 100, 45),
        (6,  'GZ-ST',  'شاش معقم',           'Sterile gauze',         'pack',   350, 60, 200),
        (7,  'ALC-70', 'كحول 70%',           'Alcohol 70%',           'bottle', 120, 30, 500),
        (8,  'TAPE-1', 'بلاستر طبي',         'Medical tape',          'roll',   200, 40, NULL),
        (9,  'CATH-F', 'قسطرة بولية',        'Foley catheter',        'piece',   40, 25, 25),
        (10, 'IVSET',  'جهاز محلول',         'IV giving set',         'piece',  300, 60, 600)
      ) AS v(ord, sku, ar, en, unit, opening, min_qty, expires_in) ORDER BY ord
    LOOP
      INSERT INTO items (hospital_id, sku, name_ar, name_en, unit, stock_qty, min_qty,
                         expiry_date, created_at)
      VALUES (h, r.sku, r.ar, r.en, r.unit, r.opening, r.min_qty,
              current_date + r.expires_in, now() - interval '15 days')
      RETURNING id INTO rid;
      item_ids := item_ids || rid;

      INSERT INTO stock_movements (hospital_id, item_id, movement_type, qty_change,
                                   balance_after, created_by, note, created_at)
      VALUES (h, rid, 'receive', r.opening, r.opening, keeper, 'opening balance',
              now() - interval '15 days');
    END LOOP;

    -- Plan the requests first; fulfilments are applied afterwards in time order
    -- so that stock balances stay chronologically correct.
    CREATE TEMP TABLE plan (request_id bigint, done_at timestamptz) ON COMMIT DROP;

    FOR d IN REVERSE 14..0 LOOP
      n := CASE WHEN d = 0 THEN 6 ELSE 5 + floor(random() * 6)::int END;
      FOR i IN 1..n LOOP
        k := 1 + floor(random() * 4)::int;
        v_priority := CASE WHEN random() < 0.2 THEN 'urgent' ELSE 'normal' END;

        IF d = 0 THEN
          -- open work for the live demo: 3 pending, 3 approved
          t_created := now() - make_interval(mins => 20 + i * 15);
          v_status  := CASE WHEN i <= 3 THEN 'pending_approval' ELSE 'approved' END;
        ELSE
          t_created := now() - make_interval(days => d, mins => floor(random() * 600)::int);
          v_status  := CASE
                         WHEN random() < 0.08 THEN 'rejected'
                         WHEN random() < 0.05 THEN 'cancelled'
                         ELSE 'approved'
                       END;
        END IF;

        t_decided := t_created + make_interval(mins =>
          CASE WHEN d = 0 THEN 5
               WHEN v_priority = 'urgent' THEN 5 + floor(random() * 40)::int
               ELSE 20 + floor(random() * 340)::int END);
        t_done := t_decided + make_interval(mins => 15 + floor(random() * 420)::int);

        INSERT INTO requests (hospital_id, department_id, requested_by, status, priority,
                              decided_by, rejection_reason, created_at, decided_at,
                              cancelled_at, updated_at)
        VALUES (h, dept_ids[k], req_ids[k], v_status, v_priority,
                CASE WHEN v_status IN ('approved', 'rejected') THEN appr_ids[k] END,
                CASE WHEN v_status = 'rejected' THEN 'الكمية أكبر من الاحتياج' END,
                t_created,
                CASE WHEN v_status IN ('approved', 'rejected') THEN t_decided END,
                CASE WHEN v_status = 'cancelled' THEN t_created + interval '10 minutes' END,
                CASE v_status
                  WHEN 'pending_approval' THEN t_created
                  WHEN 'cancelled' THEN t_created + interval '10 minutes'
                  ELSE t_decided END)
        RETURNING id INTO rid;

        INSERT INTO request_items (hospital_id, request_id, item_id, qty_requested)
        SELECT h, rid, x.id, 2 + floor(random() * 12)::int
        FROM unnest(item_ids) AS x(id)
        ORDER BY random()
        LIMIT 1 + floor(random() * 3)::int;

        INSERT INTO request_events (hospital_id, request_id, actor_id, to_status, created_at)
        VALUES (h, rid, req_ids[k], 'pending_approval', t_created);

        IF v_status IN ('approved', 'rejected') THEN
          INSERT INTO request_events (hospital_id, request_id, actor_id, from_status,
                                      to_status, note, created_at)
          VALUES (h, rid, appr_ids[k], 'pending_approval', v_status,
                  CASE WHEN v_status = 'rejected' THEN 'الكمية أكبر من الاحتياج' END, t_decided);
        ELSIF v_status = 'cancelled' THEN
          INSERT INTO request_events (hospital_id, request_id, actor_id, from_status,
                                      to_status, created_at)
          VALUES (h, rid, req_ids[k], 'pending_approval', 'cancelled',
                  t_created + interval '10 minutes');
        END IF;

        IF d > 0 AND v_status = 'approved' THEN
          INSERT INTO plan VALUES (rid, t_done);
        END IF;
      END LOOP;
    END LOOP;

    FOR r IN SELECT * FROM plan ORDER BY done_at, request_id LOOP
      any_short := false;
      FOR li IN SELECT * FROM request_items WHERE request_id = r.request_id ORDER BY item_id LOOP
        SELECT stock_qty INTO stock FROM items WHERE id = li.item_id FOR UPDATE;
        give := least(stock, li.qty_requested);
        any_short := any_short OR give < li.qty_requested;

        UPDATE request_items
        SET qty_fulfilled = give, shortage = give < qty_requested
        WHERE id = li.id;

        IF give > 0 THEN
          UPDATE items SET stock_qty = stock - give, updated_at = r.done_at WHERE id = li.item_id;
          INSERT INTO stock_movements (hospital_id, item_id, movement_type, qty_change,
                                       balance_after, request_id, created_by, created_at)
          VALUES (h, li.item_id, 'issue', -give, stock - give, r.request_id, keeper, r.done_at);
        END IF;
      END LOOP;

      v_status := CASE WHEN any_short THEN 'partially_fulfilled' ELSE 'fulfilled' END;

      UPDATE requests
      SET status = v_status, fulfilled_by = keeper, fulfilled_at = r.done_at,
          updated_at = r.done_at
      WHERE id = r.request_id;

      INSERT INTO request_events (hospital_id, request_id, actor_id, from_status,
                                  to_status, created_at)
      VALUES (h, r.request_id, keeper, 'approved', v_status, r.done_at);
    END LOOP;

    DROP TABLE plan;
  END LOOP;
END
$seed$;

-- 001_init: initial v0 schema.
-- Never edit this file after it has been applied; add a new numbered migration.
-- The migration runner wraps each file in a transaction.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE hospitals (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name_ar     text        NOT NULL,
  name_en     text        NOT NULL,
  timezone    text        NOT NULL DEFAULT 'Africa/Cairo',
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Every tenant table has UNIQUE (hospital_id, id) so that foreign keys can be
-- composite: a row can never point at a row belonging to another hospital.

CREATE TABLE departments (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id  bigint      NOT NULL REFERENCES hospitals (id),
  name_ar      text        NOT NULL,
  name_en      text        NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hospital_id, id),
  UNIQUE (hospital_id, name_en)
);

CREATE TABLE users (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id    bigint      NOT NULL REFERENCES hospitals (id),
  department_id  bigint,
  username       text        NOT NULL,
  password_hash  text        NOT NULL,
  full_name      text        NOT NULL,
  role           text        NOT NULL
                 CHECK (role IN ('requester', 'approver', 'storekeeper', 'manager')),
  is_active      boolean     NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hospital_id, id),
  FOREIGN KEY (hospital_id, department_id) REFERENCES departments (hospital_id, id),
  CONSTRAINT users_department_required
    CHECK (role NOT IN ('requester', 'approver') OR department_id IS NOT NULL)
);
-- Login is username + password only, so usernames are unique across hospitals.
CREATE UNIQUE INDEX users_username_key ON users (lower(username));

CREATE TABLE items (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id  bigint      NOT NULL REFERENCES hospitals (id),
  sku          text        NOT NULL,
  name_ar      text        NOT NULL,
  name_en      text        NOT NULL,
  unit         text        NOT NULL CHECK (unit IN ('piece', 'box', 'pack', 'bottle', 'roll')),
  stock_qty    integer     NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  min_qty      integer     NOT NULL DEFAULT 0 CHECK (min_qty >= 0),
  expiry_date  date,
  is_active    boolean     NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hospital_id, id),
  UNIQUE (hospital_id, sku)
);

CREATE TABLE requests (
  id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id       bigint      NOT NULL REFERENCES hospitals (id),
  department_id     bigint      NOT NULL,
  requested_by      bigint      NOT NULL,
  status            text        NOT NULL DEFAULT 'pending_approval'
                    CHECK (status IN ('pending_approval', 'approved', 'fulfilled',
                                      'partially_fulfilled', 'rejected', 'cancelled')),
  priority          text        NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'urgent')),
  note              text,
  decided_by        bigint,      -- approver who approved or rejected
  fulfilled_by      bigint,      -- storekeeper
  rejection_reason  text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  decided_at        timestamptz,
  fulfilled_at      timestamptz,
  cancelled_at      timestamptz,
  updated_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hospital_id, id),
  FOREIGN KEY (hospital_id, department_id) REFERENCES departments (hospital_id, id),
  FOREIGN KEY (hospital_id, requested_by)  REFERENCES users (hospital_id, id),
  FOREIGN KEY (hospital_id, decided_by)    REFERENCES users (hospital_id, id),
  FOREIGN KEY (hospital_id, fulfilled_by)  REFERENCES users (hospital_id, id),
  -- Status and its actors/timestamps cannot disagree: the dashboard depends on them.
  CONSTRAINT requests_decision_fields CHECK (
    (status IN ('pending_approval', 'cancelled') AND decided_at IS NULL AND decided_by IS NULL)
    OR (status NOT IN ('pending_approval', 'cancelled')
        AND decided_at IS NOT NULL AND decided_by IS NOT NULL)
  ),
  CONSTRAINT requests_fulfillment_fields CHECK (
    (status IN ('fulfilled', 'partially_fulfilled')
       AND fulfilled_at IS NOT NULL AND fulfilled_by IS NOT NULL)
    OR (status NOT IN ('fulfilled', 'partially_fulfilled')
       AND fulfilled_at IS NULL AND fulfilled_by IS NULL)
  ),
  CONSTRAINT requests_cancel_fields CHECK ((status = 'cancelled') = (cancelled_at IS NOT NULL)),
  CONSTRAINT requests_rejection_reason CHECK (
    status <> 'rejected' OR length(btrim(coalesce(rejection_reason, ''))) > 0
  )
);
CREATE INDEX requests_status_idx     ON requests (hospital_id, status, created_at);
CREATE INDEX requests_department_idx ON requests (hospital_id, department_id, created_at);
CREATE INDEX requests_requester_idx  ON requests (hospital_id, requested_by, created_at);
CREATE INDEX requests_created_idx    ON requests (hospital_id, created_at);

CREATE TABLE request_items (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id    bigint  NOT NULL REFERENCES hospitals (id),
  request_id     bigint  NOT NULL,
  item_id        bigint  NOT NULL,
  qty_requested  integer NOT NULL CHECK (qty_requested > 0),
  qty_fulfilled  integer NOT NULL DEFAULT 0 CHECK (qty_fulfilled >= 0),
  shortage       boolean NOT NULL DEFAULT false,
  UNIQUE (hospital_id, id),
  UNIQUE (request_id, item_id),
  FOREIGN KEY (hospital_id, request_id) REFERENCES requests (hospital_id, id),
  FOREIGN KEY (hospital_id, item_id)    REFERENCES items (hospital_id, id),
  CHECK (qty_fulfilled <= qty_requested)
);
CREATE INDEX request_items_item_idx ON request_items (hospital_id, item_id);

CREATE TABLE request_events (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id  bigint      NOT NULL REFERENCES hospitals (id),
  request_id   bigint      NOT NULL,
  actor_id     bigint      NOT NULL,
  from_status  text,       -- NULL for the creation event
  to_status    text        NOT NULL
               CHECK (to_status IN ('pending_approval', 'approved', 'fulfilled',
                                    'partially_fulfilled', 'rejected', 'cancelled')),
  note         text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (hospital_id, request_id) REFERENCES requests (hospital_id, id),
  FOREIGN KEY (hospital_id, actor_id)   REFERENCES users (hospital_id, id)
);
CREATE INDEX request_events_request_idx ON request_events (hospital_id, request_id, created_at);

CREATE TABLE stock_movements (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id    bigint      NOT NULL REFERENCES hospitals (id),
  item_id        bigint      NOT NULL,
  movement_type  text        NOT NULL CHECK (movement_type IN ('receive', 'issue', 'adjustment')),
  qty_change     integer     NOT NULL CHECK (qty_change <> 0),
  balance_after  integer     NOT NULL CHECK (balance_after >= 0),
  request_id     bigint,
  created_by     bigint      NOT NULL,
  note           text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (hospital_id, item_id)    REFERENCES items (hospital_id, id),
  FOREIGN KEY (hospital_id, request_id) REFERENCES requests (hospital_id, id),
  FOREIGN KEY (hospital_id, created_by) REFERENCES users (hospital_id, id),
  CONSTRAINT stock_movements_direction CHECK (
    (movement_type = 'receive' AND qty_change > 0 AND request_id IS NULL)
    OR (movement_type = 'issue' AND qty_change < 0 AND request_id IS NOT NULL)
    OR (movement_type = 'adjustment' AND request_id IS NULL)
  )
);
CREATE INDEX stock_movements_item_idx ON stock_movements (hospital_id, item_id, created_at);
CREATE INDEX stock_movements_time_idx ON stock_movements (hospital_id, created_at);

-- Audit tables are append-only.
CREATE FUNCTION forbid_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END $$;

CREATE TRIGGER request_events_append_only
  BEFORE UPDATE OR DELETE ON request_events
  FOR EACH ROW EXECUTE FUNCTION forbid_change();

CREATE TRIGGER stock_movements_append_only
  BEFORE UPDATE OR DELETE ON stock_movements
  FOR EACH ROW EXECUTE FUNCTION forbid_change();

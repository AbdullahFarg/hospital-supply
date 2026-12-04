-- 002_admin_users: an administrator role that manages accounts, and an audit
-- trail of every account change.

ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('requester', 'approver', 'storekeeper', 'manager', 'admin'));

CREATE TABLE user_events (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  hospital_id  bigint      NOT NULL REFERENCES hospitals (id),
  user_id      bigint      NOT NULL,   -- the account that changed
  actor_id     bigint      NOT NULL,   -- who changed it
  action       text        NOT NULL CHECK (action IN ('created', 'updated', 'password_reset')),
  changes      jsonb       NOT NULL DEFAULT '{}',  -- never holds passwords
  created_at   timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (hospital_id, user_id)  REFERENCES users (hospital_id, id),
  FOREIGN KEY (hospital_id, actor_id) REFERENCES users (hospital_id, id)
);
CREATE INDEX user_events_user_idx ON user_events (hospital_id, user_id, created_at);

CREATE TRIGGER user_events_append_only
  BEFORE UPDATE OR DELETE ON user_events
  FOR EACH ROW EXECUTE FUNCTION forbid_change();

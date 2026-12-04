# Schema (migration 001)

المصدر الرسمي: `backend/migrations/001_init.sql`.

```mermaid
erDiagram
  hospitals ||--o{ departments : has
  hospitals ||--o{ users : has
  hospitals ||--o{ items : has
  departments ||--o{ users : employs
  departments ||--o{ requests : raises
  users ||--o{ requests : creates
  requests ||--|{ request_items : contains
  items ||--o{ request_items : requested
  requests ||--o{ request_events : audited
  items ||--o{ stock_movements : moves
  requests |o--o{ stock_movements : issues
```

| الجدول | الأعمدة المهمة |
|---|---|
| hospitals | name_ar, name_en, timezone |
| departments | name_ar, name_en |
| users | username, password_hash, role (requester, approver, storekeeper, manager, admin), department_id, is_active |
| items | sku, name_ar, name_en, unit, stock_qty, min_qty, expiry_date, is_active |
| requests | department_id, requested_by, status, priority, decided_by, fulfilled_by, rejection_reason, created_at, decided_at, fulfilled_at, cancelled_at |
| request_items | item_id, qty_requested, qty_fulfilled, shortage |
| request_events | actor_id, from_status, to_status, note, created_at |
| stock_movements | item_id, movement_type, qty_change, balance_after, request_id, created_by |
| user_events | user_id, actor_id, action, changes (من غير باسوردات)، created_at. سجل تعديلات المستخدمين، ممنوع تعديله أو مسحه |

كل الجداول (غير `hospitals`) فيها `hospital_id`.

## القاعدة نفسها بتمنع
- ربط صف بصف من مستشفى تانية (foreign keys مركّبة).
- مخزون سالب، أو تنفيذ أكتر من المطلوب.
- رفض من غير سبب.
- حالة طلب من غير الـ timestamps والمنفّذ المناسبين.
- تعديل أو مسح `request_events` و`stock_movements`.

## لازم الـ API يتأكد منه (القاعدة مش بتمنعه)
- فلترة القراءة بـ `hospital_id` من الـ token.
- انتقالات الحالة المسموحة، وصلاحية كل دور وقسم.
- إن `stock_qty` ميتغيرش من غير صف في `stock_movements`.

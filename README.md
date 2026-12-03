# Hospital Supply Requests (v0)

- `CLAUDE.md` / `PROJECT_BRIEF.md`: النطاق والقواعد
- `docs/SCHEMA.md`: شرح الـ Schema
- `backend/`: migrations وseed
- `mobile/`: تطبيق Expo (لاحقاً)

## التشغيل (PowerShell)

1. ثبّت Node.js LTS وافتح Terminal جديد:

       winget install OpenJS.NodeJS.LTS

2. اعمل مستخدم وقاعدة بيانات (هيطلب باسورد `postgres`):

       & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE ROLE hospital LOGIN PASSWORD 'hospital'" -c "CREATE DATABASE hospital_supply OWNER hospital"

3. شغّل:

       cd backend
       Copy-Item .env.example .env
       npm install
       npm run migrate
       npm run seed

## مستخدمين تجريبيين (الباسورد: `demo1234`)

| الدور | المستخدم |
|---|---|
| requester | `nurse.er`, `nurse.icu`, `nurse.surgery`, `nurse.inward` |
| approver | `head.er`, `head.icu`, `head.surgery`, `head.inward` |
| storekeeper | `store` |
| manager | `manager` |

المستشفى التانية (لاختبار العزل) نفس الأسماء وقبلها `b.` مثل `b.manager`.

## تجربة الـ Auth

بعد خطوات التشغيل، حط قيمة `JWT_SECRET` في `backend/.env` (الطريقة مكتوبة في الملف)، وبعدين:

    npm start

وفي Terminal تاني:

    $r = Invoke-RestMethod http://localhost:3000/auth/login -Method Post -ContentType 'application/json' -Body '{"username":"nurse.er","password":"demo1234"}'
    Invoke-RestMethod http://localhost:3000/auth/me -Headers @{ Authorization = "Bearer $($r.token)" }

## API الطلبات والمخزون

| الطريقة والمسار | مين |
|---|---|
| GET /items | requester, approver, storekeeper |
| POST /items/:id/receive | storekeeper |
| GET /requests , GET /requests/:id | requester (طلباته)، approver (قسمه)، storekeeper (الموافق عليها والمنفذة) |
| POST /requests , POST /requests/:id/cancel | requester |
| POST /requests/:id/approve , POST /requests/:id/reject | approver |
| POST /requests/:id/fulfill | storekeeper |

## الاختبارات

من فولدر `backend`:

    npm test

بتشتغل في schema مؤقتة وبتتمسح بعدها، فالبيانات التجريبية مش بتتغير.

## تشغيل التطبيق

محتاج Terminal للسيرفر و Terminal تاني للتطبيق.

    cd backend
    npm start

    cd mobile
    npm install
    npm run web        # على المتصفح
    npm start          # على الموبايل: امسح الـ QR بتطبيق Expo Go

على الموبايل: لازم الموبايل والكمبيوتر على نفس شبكة الـ Wi-Fi، ولو Windows Firewall سأل عن Node.js وافق على الشبكات الخاصة (Private).
التطبيق بيوصل للـ API على نفس الكمبيوتر تلقائياً، ولو عايز عنوان تاني حط `EXPO_PUBLIC_API_URL` في `mobile/.env`.

## قبل الـ Pilot

- السيرفر شغال HTTP من غير تشفير: لازم HTTPS.
- امسح المستخدمين التجريبيين (`demo1234`) واستخدم قاعدة بيانات جديدة.
- حدد `CORS_ORIGIN` بعنوان نسخة الويب.
- مفيش لسه شاشة لإضافة المستخدمين والأقسام والأصناف: بتتضاف في قاعدة البيانات.
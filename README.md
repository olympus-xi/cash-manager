# รายรับรายจ่าย (Personal Expense Tracker)

เว็บแอป PWA สำหรับจดรายรับ–รายจ่ายส่วนตัวบนมือถือ พร้อมแดชบอร์ดสรุปรายเดือน

- จดรายการเร็ว: จำนวนเงิน → หมวด → บันทึก
- หน้าหลักแสดงยอดรับ/จ่าย/คงเหลือของเดือนปัจจุบัน + รายการทั้งหมด
- แดชบอร์ดรายเดือน: แยกหมวด, แนวโน้ม 6 เดือน, เลือกดูเดือนย้อนหลัง
- หมวดเริ่มต้นพร้อมใช้ และจัดการ/เรียงลำดับหมวดได้เอง
- Export ข้อมูลเป็น CSV (เปิดใน Excel/Google Sheets ได้)
- ติดตั้งลงหน้าจอโฮมได้ (PWA) และมีหน้าออฟไลน์
- ผู้ใช้เดียว ล็อกอินด้วย OTP 6 หลักทางอีเมล

## Tech Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS
- Supabase (Postgres + Auth + Row Level Security)
- Vercel (hosting)
- Vitest + React Testing Library

## โครงสร้างข้อมูล

- `supabase/migrations/20261208000001_init.sql` — ตาราง `categories`, `transactions`, RLS และ trigger บังคับชนิดหมวด
- เงินเก็บเป็นจำนวนเต็ม **สตางค์** (`amount_satang`)
- เดือนคำนวณตามเขตเวลา `Asia/Bangkok`

## เริ่มใช้ในเครื่อง

### 1. เตรียม Supabase

1. สร้าง project ที่ [supabase.com](https://supabase.com)
2. เปิด SQL Editor แล้วรันไฟล์ `supabase/migrations/20261208000001_init.sql`
   (หรือใช้ CLI: `supabase db push`)
3. Authentication → Providers → Email: เปิดใช้งาน
4. Authentication → Email Templates → **Magic Link**: เพิ่ม `{{ .Token }}` ในเนื้อหาอีเมล
   (เพื่อให้ผู้ใช้ได้รับรหัส 6 หลัก; ลิงก์ในอีเมลก็ใช้ได้ผ่าน `/auth/callback`)
5. Authentication → ปิด **"Allow new users to sign up"**
6. Authentication → Users → **Add user** ด้วยอีเมลของคุณ (ยืนยันอีเมลให้เรียบร้อย)
7. คัดลอก `Project URL` และ `anon public key` จาก Project Settings → API

### 2. ตั้งค่า env

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

### 3. รัน

```bash
npm install
npm run dev
```

เปิด http://localhost:3000 → กรอกอีเมล → กรอกรหัส OTP 6 หลักจากอีเมล

## Deploy (Vercel + Supabase)

1. Push โปรเจกต์นี้ขึ้น Git repository
2. Import เข้า Vercel
3. ใส่ Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy
5. กลับไปที่ Supabase → Authentication → URL Configuration → ตั้ง **Site URL** เป็นโดเมน Vercel (`https://<app>.vercel.app`)

> Auth ใช้ OTP พิมพ์ในแอป ไม่ต้องตั้ง redirect URL สำหรับ magic link

## Acceptance Checklist (9 ข้อ)

1. [ ] เปิดจากไอคอนหน้าจอโฮม → บันทึกรายจ่าย 1 รายการได้ภายใน ≤ 10 วินาที
2. [ ] ยอดรับ/จ่าย/คงเหลือเดือนปัจจุบันตรงกับผลรวมรายการจริง
3. [ ] เลื่อนดูเดือนก่อนหน้า/ถัดไป เปิดรายการเดือนเก่า และแก้/ลบได้
4. [ ] ยอดแยกหมวดรวมเท่ากับรายจ่ายรวม และหมวด "อื่น ๆ" ปรากฏเมื่อมีรายการ
5. [ ] แก้/ลบรายการแล้วยอดทุกหน้าอัปเดต; สลับรายรับ⇄รายจ่ายแล้วหมวดเป็น "อื่น ๆ" ของชนิดใหม่
6. [ ] ติดตั้งลงหน้าจอโฮมได้ (Chrome: Install app / iOS Safari: Share → Add to Home Screen)
7. [ ] ปิด/เปิดแอป และล็อกอิน OTP ใหม่แล้วข้อมูลยังอยู่
8. [ ] ไฟล์ CSV เปิดใน Excel/Google Sheets ได้ ภาษาไทยไม่เพี้ยน
9. [ ] UI ภาษาไทย หน่วยบาท ใช้งานมือเดียวบนจอ 375px ได้ ไม่ล้น

## Scripts

| คำสั่ง | ทำอะไร |
|--------|--------|
| `npm run dev` | รันโหมดพัฒนา |
| `npm run build` | build สำหรับ production (ใช้ webpack) |
| `npm start` | รัน production build |
| `npm test` | รันชุดทดสอบทั้งหมด |
| `npm run typecheck` | ตรวจ TypeScript |
| `npm run lint` | ตรวจ ESLint |

## หมายเหตุ

- ถ้า deploy บน Linux/macOS ปกติ สามารถเปลี่ยน `next build --webpack` / `next dev --webpack` กลับเป็น Turbopack ได้
- ข้อมูลทั้งหมดผูกกับผู้ใช้เดียวผ่าน RLS; คนอื่นสมัครไม่ได้เพราะปิด signup
- Export CSV ได้ที่หน้า ตั้งค่า → ดาวน์โหลดข้อมูล (CSV)
- Service worker เวอร์ชัน `expense-tracker-v1`; เมื่อ deploy เวอร์ชันใหม่ให้ bump ค่าใน `public/sw.js` เพื่อล้าง cache เก่า

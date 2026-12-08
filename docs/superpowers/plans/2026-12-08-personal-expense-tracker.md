# Personal Expense Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** สร้างเว็บแอป PWA จดรายรับ–รายจ่ายส่วนตัวบนมือถือ พร้อมแดชบอร์ดสรุปรายเดือน

**Architecture:** Next.js App Router (mobile-first) อ่านข้อมูลผ่าน Supabase Postgres ด้วย RLS, เขียนผ่าน Server Actions; ตรรกะเงิน/เดือน/สรุปเป็นฟังก์ชันบริสุทธิ์ที่ทดสอบแยกได้; PWA manifest + service worker แบบเขียนเอง (ไม่พึ่งปลั๊กอิน)

**Tech Stack:** Next.js 15+ (App Router, TypeScript, Tailwind), Supabase (`@supabase/supabase-js`, `@supabase/ssr`), Recharts, Vitest + React Testing Library, Vercel

**Spec:** `docs/superpowers/specs/2026-12-08-personal-expense-tracker-design.md`

## Global Constraints

- Node.js 20+; ใช้ version stable ล่าสุดของ dependency ทุกตัว; TypeScript `strict: true`
- เงินเก็บเป็น **จำนวนเต็มสตางค์** (`amount_satang`, 1 บาท = 100 สตางค์) — ห้ามใช้ float เก็บยอด
- เขตเวลา `Asia/Bangkok` ใช้กำหนดเดือน; เก็บวันที่เป็น `date` แบบสากล (`YYYY-MM-DD`), UI แสดง พ.ศ.
- UI ภาษาไทยทั้งหมด, สกุลเงินบาท; ระยะห่าง/ขนาดปุ่มต้องใช้มือเดียวบนจอ 375–430px ได้
- ต้องมีหมวด `อื่น ๆ` ของแต่ละ kind (`is_fallback = true`) — ลบไม่ได้, มีได้ kind ละ 1 แถว, `category_id` เป็น NOT NULL
- ชนิดหมวดต้องตรงกับชนิดรายการเสมอ; สลับ income⇄expense ให้รีเซ็ตหมวดเป็น fallback ของ kind ใหม่
- โน้ตยาวไม่เกิน 200 ตัวอักษร; จำนวนเงินต้อง > 0
- Auth ใช้ **OTP 6 หลักทางอีเมล** (ห้ามใช้ magic link), ผู้ใช้เดียว, ปิดการสมัครสาธารณะ
- วันที่ของรายการต้องไม่เป็นวันในอนาคต (เทียบกับวันนี้ใน Bangkok)
- PWA ต้องติดตั้งลงหน้าจอโฮมได้ (manifest + service worker + icon 192/512)
- ไฟล์ `lib/actions/*.ts` ขึ้นต้นด้วย `'use server'`; ฟังก์ชันที่ถูกเรียกจาก client component ต้องเป็น `async` และรับเฉพาะค่าที่ serialize ได้ (ห้ามส่ง function ข้าม server→client boundary)

## Review Focus

1. **จำนวนเงินที่ผู้ใช้พิมพ์** — มี comma, ทศนิยม 1–2 ตำแหน่ง, 0, ค่าติดลบ, ตัวอักษร ต้อง parse/ปฏิเสธถูกต้อง ไม่ปัดเพี้ยน (Task 1)
2. **ขอบเดือนตามเวลา Bangkok** — รายการเวลา 00:30 ของวันที่ 1 ต้องอยู่เดือนใหม่ ไม่ใช่เดือนก่อน; 23:59 วันสุดท้ายต้องอยู่เดือนเดิม (Task 2, Task 9)
3. **หมวดกับชนิดรายการหลุดกัน** — สลับ income⇄expense ตอนแก้ไข หรือลบหมวดที่มีรายการ ต้องไม่ทำให้ยอดแยกหมวดรวมไม่ครบ (Task 2, Task 5, Task 6)
4. **เดือนว่าง/รายจ่ายเป็นศูนย์** — แดชบอร์ดต้องไม่หารด้วยศูนย์หรือ crash และแสดง empty state ที่อ่านรู้เรื่อง (Task 7, Task 9)
5. **บันทึกไม่สำเร็จ/กดบันทึกซ้ำ** — ต้องแสดง error ภาษาไทย, ไม่ล้างข้อมูลที่พิมพ์, และปุ่มต้องกันการส่งซ้ำระหว่างรอ (Task 7)

---

## File Structure

```
app/
  layout.tsx                  # root layout (ฟอนต์, PWA register, theme)
  page.tsx                    # Home: เดือนปัจจุบัน + รายการทั้งหมด + FAB
  globals.css
  login/page.tsx              # อีเมล → OTP 2 ขั้น
  login/login-form.tsx        # client component
  summary/page.tsx            # แดชบอร์ดรายเดือน (?month=YYYY-MM)
  transactions/page.tsx       # รายการรายเดือน (?month=YYYY-MM)
  settings/page.tsx           # หมวด, export CSV, ออกจากระบบ
  settings/category-manager.tsx
  settings/export/route.ts    # GET CSV
  offline/page.tsx            # fallback เมื่อออฟไลน์
  manifest.ts                 # PWA manifest
components/
  add-transaction-sheet.tsx   # bottom sheet บันทึก/แก้ไข
  transaction-list.tsx        # list + empty state
  transaction-item.tsx
  summary-cards.tsx
  category-breakdown.tsx      # client (Recharts หรือแท่ง)
  trend-chart.tsx             # client (Recharts)
  month-switcher.tsx          # client: ◀ เดือน ▶ (ลิงก์)
  bottom-nav.tsx
  pwa-register.tsx            # client: ลงทะเบียน service worker
lib/
  types.ts                    # Kind, Category, Transaction, totals
  money.ts                    # parse/format สตางค์
  months.ts                   # MonthKey, Bangkok month utils
  domain/transactions.ts      # validate draft, fallback category
  domain/summary.ts           # summarize, categoryBreakdown
  csv.ts                      # toTransactionsCsv
  supabase/client.ts          # browser client
  supabase/server.ts          # server client (cookies)
  supabase/middleware.ts      # session refresh + guard
  data/categories.ts          # list/seed/create/rename/reorder/delete
  data/transactions.ts        # list by month, trend, CRUD
  data/mappers.ts             # snake_case row → camelCase type
  actions/auth.ts             # OTP request/verify, sign out
  actions/transactions.ts     # saveTransaction, removeTransaction
  actions/categories.ts       # saveCategory, removeCategory, reorderCategories
middleware.ts                 # เรียก lib/supabase/middleware
supabase/migrations/20261208000001_init.sql
public/icons/icon.png, icon-512.png, apple-touch-icon.png
public/sw.js
scripts/generate-icons.mjs
tests/
  money.test.ts
  months.test.ts
  transaction-domain.test.ts
  summary.test.ts
  csv.test.ts
  auth-actions.test.ts
  transaction-actions.test.ts
  category-actions.test.ts
  components/add-transaction-sheet.test.tsx
  components/transaction-list.test.tsx
  components/month-switcher.test.tsx
  setup.ts
vitest.config.ts
.env.example
README.md
```

---

### Task 1: Scaffold + money utilities

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `app/layout.tsx`, `app/globals.css`, `app/page.tsx`, `lib/money.ts`, `lib/types.ts`, `tests/money.test.ts`, `tests/setup.ts`, `vitest.config.ts`, `.env.example`, `README.md`

**Interfaces:**
- Consumes: —
- Produces: `parseAmountToSatang(input: string): number | null`, `formatSatang(satang: number, opts?: { showSymbol?: boolean }): string`; types `Kind`, `Category`, `Transaction`, `MonthlyTotals` ใน `lib/types.ts`

- [ ] **Step 1: Scaffold Next.js + ติดตั้ง dependency**

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --no-src-dir --use-npm --import-alias "@/*"
npm i @supabase/supabase-js @supabase/ssr recharts
npm i -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom @types/node
```

เพิ่ม scripts ใน `package.json`: `"test": "vitest run"`, `"test:watch": "vitest"`, `"typecheck": "tsc --noEmit"`.

- [ ] **Step 2: ตั้งค่า Vitest**

`vitest.config.ts` ชี้ `environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`, alias `@` → project root; `tests/setup.ts` import `@testing-library/jest-dom/vitest`.

- [ ] **Step 3: เขียน failing test**

```ts
// tests/money.test.ts
import { describe, expect, it } from 'vitest';
import { formatSatang, parseAmountToSatang } from '@/lib/money';

describe('parseAmountToSatang', () => {
  it('converts whole baht to satang', () => {
    expect(parseAmountToSatang('120')).toBe(12000);
  });
  it('accepts 1-2 decimals and comma grouping', () => {
    expect(parseAmountToSatang('120.5')).toBe(12050);
    expect(parseAmountToSatang('1,200.50')).toBe(120050);
  });
  it('rejects zero, negative, >2 decimals and junk', () => {
    expect(parseAmountToSatang('0')).toBeNull();
    expect(parseAmountToSatang('-5')).toBeNull();
    expect(parseAmountToSatang('120.555')).toBeNull();
    expect(parseAmountToSatang('abc')).toBeNull();
  });
});

describe('formatSatang', () => {
  it('formats with two decimals and grouping', () => {
    expect(formatSatang(120050)).toBe('1,200.50');
    expect(formatSatang(0)).toBe('0.00');
  });
  it('optionally adds ฿', () => {
    expect(formatSatang(120050, { showSymbol: true })).toBe('฿1,200.50');
  });
});
```

- [ ] **Step 4: Run test ให้ fail**

Run: `npm test -- tests/money.test.ts`
Expected: FAIL — ไม่พบ `@/lib/money`

- [ ] **Step 5: Implement `lib/money.ts` + `lib/types.ts`**

```ts
// lib/money.ts
export function parseAmountToSatang(input: string): number | null {
  const raw = input.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const satang = Math.round(Number(raw) * 100);
  return satang > 0 && Number.isSafeInteger(satang) ? satang : null;
}
export function formatSatang(satang: number, opts: { showSymbol?: boolean } = {}): string {
  const text = (satang / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return opts.showSymbol ? `฿${text}` : text;
}
```

`lib/types.ts`:

```ts
export type Kind = 'income' | 'expense';
export interface Category { id: string; name: string; kind: Kind; icon: string; color: string; sortOrder: number; isDefault: boolean; isFallback: boolean; }
export interface Transaction { id: string; kind: Kind; amountSatang: number; categoryId: string; occurredOn: string; note: string | null; }
export interface MonthlyTotals { incomeSatang: number; expenseSatang: number; balanceSatang: number; }
```

- [ ] **Step 6: Run test ให้ผ่าน + typecheck**

Run: `npm test` และ `npm run typecheck`
Expected: PASS ทั้งคู่

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "chore: scaffold Next.js and add money utilities"
```

---

### Task 2: Month utilities + transaction domain rules

**Files:**
- Create: `lib/months.ts`, `lib/domain/transactions.ts`, `tests/months.test.ts`, `tests/transaction-domain.test.ts`
- Modify: `lib/types.ts` (เพิ่ม `TransactionDraft`, `ValidatedTransaction`)

**Interfaces:**
- Consumes: `Kind`, `Category`, `parseAmountToSatang`
- Produces:
  - `type MonthKey = string` (`YYYY-MM`), `bangkokToday(now?: Date): string`, `bangkokMonthKey(now?: Date): MonthKey`, `isMonthKey(v: string): boolean`, `monthRange(k: MonthKey): { start: string; endExclusive: string }`, `addMonths(k: MonthKey, delta: number): MonthKey`, `formatThaiMonth(k: MonthKey): string`, `formatThaiDate(date: string): string`
  - `validateTransactionDraft(draft: TransactionDraft, categories: Category[]): { ok: true; value: ValidatedTransaction } | { ok: false; error: string }`
  - `fallbackCategory(categories: Category[], kind: Kind): Category`

- [ ] **Step 1: เขียน failing tests**

```ts
// tests/months.test.ts (ค่าสำคัญ)
expect(bangkokMonthKey(new Date('2026-11-30T17:30:00Z'))).toBe('2026-12'); // 00:30 วันที่ 1 ธ.ค. Bangkok
expect(bangkokMonthKey(new Date('2026-12-31T16:59:00Z'))).toBe('2026-12'); // 23:59 วันที่ 31 ธ.ค.
expect(bangkokMonthKey(new Date('2026-12-31T17:00:00Z'))).toBe('2027-01'); // 00:00 วันที่ 1 ม.ค.
expect(monthRange('2026-12')).toEqual({ start: '2026-12-01', endExclusive: '2027-01-01' });
expect(addMonths('2026-12', 1)).toBe('2027-01');
expect(addMonths('2026-01', -1)).toBe('2025-12');
expect(formatThaiMonth('2026-12')).toBe('ธันวาคม 2569');
expect(isMonthKey('2026-12')).toBe(true);
expect(isMonthKey('2026-13')).toBe(false);
```

```ts
// tests/transaction-domain.test.ts (ค่าสำคัญ)
const food = { id: 'c1', name: 'อาหาร', kind: 'expense', icon: '🍜', color: '#000', sortOrder: 1, isDefault: true, isFallback: false } as const;
const expenseOther = { ...food, id: 'c2', name: 'อื่น ๆ', isFallback: true };
const incomeOther = { ...food, id: 'c3', kind: 'income', name: 'อื่น ๆ', isFallback: true };
const cats = [food, expenseOther, incomeOther];
expect(validateTransactionDraft({ kind: 'expense', amount: '120.50', categoryId: 'c1', occurredOn: '2026-12-08' }, cats))
  .toEqual({ ok: true, value: { kind: 'expense', amountSatang: 12050, categoryId: 'c1', occurredOn: '2026-12-08', note: null } });
expect(validateTransactionDraft({ kind: 'expense', amount: '0', categoryId: 'c1', occurredOn: '2026-12-08' }, cats)).toMatchObject({ ok: false });
expect(validateTransactionDraft({ kind: 'expense', amount: '10', categoryId: 'c3', occurredOn: '2026-12-08' }, cats)).toMatchObject({ ok: false, error: 'หมวดไม่ตรงกับชนิดรายการ' });
expect(validateTransactionDraft({ kind: 'expense', amount: '10', categoryId: 'c1', occurredOn: '2026-12-08', note: 'x'.repeat(201) }, cats)).toMatchObject({ ok: false });
expect(validateTransactionDraft({ kind: 'expense', amount: '10', categoryId: 'c1', occurredOn: '2999-01-01' }, cats)).toMatchObject({ ok: false });
expect(fallbackCategory(cats, 'income').id).toBe('c3');
```

- [ ] **Step 2: Run ให้ fail**

Run: `npm test -- tests/months.test.ts tests/transaction-domain.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement**

`lib/months.ts`: ใช้ `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year, month, day })` สำหรับ `bangkokToday`; month key = 7 ตัวแรก; `monthRange` คำนวณจาก `Date.UTC`; `formatThaiMonth` ใช้ array ชื่อเดือนไทย + `year + 543`; `formatThaiDate` คืน `"8 ธ.ค."` (วัน + ชื่อย่อ).

`lib/domain/transactions.ts`: ตรวจตามลำดับ — parse เงิน (`parseAmountToSatang`; error `'จำนวนเงินต้องมากกว่า 0'`), ตรวจ `categoryId` มีจริง (`'กรุณาเลือกหมวด'`), kind ตรง (`'หมวดไม่ตรงกับชนิดรายการ'`), วันที่ตรง regex `^\d{4}-\d{2}-\d{2}$` และไม่เกิน `bangkokToday()` (`'วันที่ไม่ถูกต้อง'`), note trim และ ≤ 200 (`'โน้ตยาวเกิน 200 ตัวอักษร'`, ว่าง → `null`). `fallbackCategory` หา `isFallback && kind` ถ้าไม่พบ throw

- [ ] **Step 4: Run ให้ผ่าน + typecheck**

Run: `npm test` และ `npm run typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add Bangkok month utilities and transaction validation"
```

---

### Task 3: Supabase schema, clients, middleware

**Files:**
- Create: `supabase/migrations/20261208000001_init.sql`, `lib/supabase/client.ts`, `lib/supabase/server.ts`, `lib/supabase/middleware.ts`, `middleware.ts`
- Modify: `.env.example`

**Interfaces:**
- Consumes: —
- Produces: `createBrowserClient(): SupabaseClient`, `createServerSupabase(): Promise<SupabaseClient>`, `updateSession(request: NextRequest): Promise<NextResponse>`; ตาราง `public.categories`, `public.transactions` + RLS + trigger

- [ ] **Step 1: เขียน migration SQL**

ต้องมีครบตามนี้ (ชื่อ/ชนิดตรงตามที่ระบุ):

```sql
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  kind text not null check (kind in ('income','expense')),
  icon text not null default '',
  color text not null default '#6b7280',
  sort_order int not null default 0,
  is_default boolean not null default false,
  is_fallback boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index categories_one_fallback_per_kind on public.categories (user_id, kind) where is_fallback;
create index categories_user_sort_idx on public.categories (user_id, kind, sort_order);
alter table public.categories enable row level security;
create policy "categories_owner_all" on public.categories
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('income','expense')),
  amount_satang bigint not null check (amount_satang > 0),
  category_id uuid not null references public.categories(id),
  occurred_on date not null default ((now() at time zone 'Asia/Bangkok')::date),
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index transactions_user_month_idx on public.transactions (user_id, occurred_on desc);
alter table public.transactions enable row level security;
create policy "transactions_owner_all" on public.transactions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create function public.enforce_transaction_category() returns trigger
language plpgsql security definer set search_path = public as $$
declare c public.categories%rowtype;
begin
  select * into c from public.categories where id = new.category_id;
  if not found then raise exception 'category_not_found'; end if;
  if c.user_id <> new.user_id then raise exception 'category_wrong_user'; end if;
  if c.kind <> new.kind then raise exception 'category_kind_mismatch'; end if;
  return new;
end $$;
create trigger transactions_enforce_category
  before insert or update of category_id, kind on public.transactions
  for each row execute function public.enforce_transaction_category();

create function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger transactions_touch_updated_at
  before update on public.transactions
  for each row execute function public.touch_updated_at();
```

- [ ] **Step 2: สร้าง Supabase clients + middleware**

`lib/supabase/server.ts` ใช้ `@supabase/ssr` `createServerClient` กับ `await cookies()` (Next 15); `lib/supabase/client.ts` ใช้ `createBrowserClient`; `lib/supabase/middleware.ts` refresh session แล้ว redirect ไป `/login` เมื่อไม่มี user และ path ไม่อยู่ใน (`/login`, `/auth`, `/offline`, `/_next`, `/icons`, `/sw.js`, `/manifest.webmanifest`).

- [ ] **Step 3: เพิ่ม env**

`.env.example`:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

- [ ] **Step 4: Apply migration + verify schema**

สร้าง/เชื่อม Supabase project (ถ้ายังไม่มี) แล้วรัน migration (CLI `supabase db push` หรือวาง SQL ใน SQL Editor) แล้วตรวจ:

```sql
select count(*) from pg_policies where schemaname = 'public';          -- expected: 2
select count(*) from pg_trigger where tgname = 'transactions_enforce_category'; -- expected: 1
```

- [ ] **Step 5: Build ให้ผ่าน**

Run: `npm run typecheck && npm run build` (ใส่ env ปลอมใน `.env.local` ได้)
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: add Supabase schema, clients and auth middleware"
```

---

### Task 4: Email OTP login

**Files:**
- Create: `lib/actions/auth.ts`, `app/login/page.tsx`, `app/login/login-form.tsx`, `tests/auth-actions.test.ts`
- Modify: `app/layout.tsx` (ถ้าจำเป็น)

**Interfaces:**
- Consumes: `createServerSupabase()`
- Produces: `requestLoginOtp(email: string): Promise<{ ok: boolean; error?: string }>`, `verifyLoginOtp(email: string, token: string): Promise<{ ok: boolean; error?: string }>`, `signOut(): Promise<void>`

- [ ] **Step 1: เขียน failing test (mock Supabase + next/navigation)**

```ts
// tests/auth-actions.test.ts
vi.mock('@/lib/supabase/server', () => ({ createServerSupabase: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
// 1) requestLoginOtp('me@example.com') ต้องเรียก signInWithOtp({ email: 'me@example.com', options: { shouldCreateUser: false } })
// 2) verifyLoginOtp('me@example.com', ' 123456 ') ต้องเรียก verifyOtp({ email, token: '123456', type: 'email' }) แล้ว redirect('/')
// 3) เมื่อ Supabase คืน error ต้องได้ { ok: false, error: <ข้อความไทย> }
```

- [ ] **Step 2: Run ให้ fail**

Run: `npm test -- tests/auth-actions.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement actions + หน้า login 2 ขั้น**

`requestLoginOtp` และ `verifyLoginOtp` เรียก `revalidatePath`/`redirect` ตามผล; ข้อความ error ไทย เช่น `'ส่งรหัสไม่สำเร็จ ลองใหม่อีกครั้ง'`, `'รหัสไม่ถูกต้องหรือหมดอายุ'`.
`login-form.tsx` (client): ขั้น 1 ช่องอีเมล → ขั้น 2 ช่องรหัส 6 หลัก (`inputMode="numeric"`, `maxLength={6}`), ปุ่ม disabled ระหว่างรอ, แสดง error; ปุ่มย้อนกลับไปแก้อีเมลได้.

- [ ] **Step 4: Run test + typecheck**

Run: `npm test -- tests/auth-actions.test.ts && npm run typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add email OTP login"
```

---

### Task 5: Categories — defaults, data layer, actions

**Files:**
- Create: `lib/data/mappers.ts`, `lib/data/categories.ts`, `lib/actions/categories.ts`, `tests/category-actions.test.ts`
- Modify: `lib/types.ts` (ถ้าต้องการ type `DefaultCategory`)

**Interfaces:**
- Consumes: `createServerSupabase()`, `Category`, `Kind`
- Produces:
  - `DEFAULT_CATEGORIES: ReadonlyArray<{ name: string; kind: Kind; icon: string; color: string; sortOrder: number; isFallback: boolean }>`
  - `ensureDefaultCategories(supabase): Promise<void>` — ถ้าผู้ใช้ยังไม่มีหมวดใด ๆ ให้ insert defaults
  - `listCategories(supabase): Promise<Category[]>`
  - `saveCategory(input: { id?: string; name: string; kind: Kind; icon: string; color: string }): Promise<{ ok: boolean; error?: string }>`
  - `removeCategory(id: string): Promise<{ ok: boolean; error?: string }>`
  - `reorderCategories(ids: string[]): Promise<{ ok: boolean; error?: string }>`
  - `mapCategoryRow(row: Record<string, unknown>): Category`

- [ ] **Step 1: เขียน failing test**

```ts
// ค่าสำคัญ
expect(DEFAULT_CATEGORIES.filter((c) => c.isFallback && c.kind === 'expense')).toHaveLength(1);
expect(DEFAULT_CATEGORIES.filter((c) => c.isFallback && c.kind === 'income')).toHaveLength(1);
expect(DEFAULT_CATEGORIES.some((c) => c.name === 'อาหาร' && c.kind === 'expense')).toBe(true);
// removeCategory บนหมวด fallback ต้องคืน { ok: false } และไม่เรียก delete
// removeCategory หมวดปกติ (mock client) ต้อง update transactions → delete category ตามลำดับ
```

- [ ] **Step 2: Run ให้ fail**

Run: `npm test -- tests/category-actions.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement**

ค่า seed: รายจ่าย `อาหาร 🍜 #f59e0b`, `เดินทาง 🚌 #3b82f6`, `ช้อปปิ้ง 🛍️ #ec4899`, `บิล/สาธารณูปโภค 🧾 #8b5cf6`, `สุขภาพ 💊 #10b981`, `บันเทิง 🎬 #f43f5e`, `อื่น ๆ 📦 #6b7280 (fallback)`; รายรับ `เงินเดือน 💼 #10b981`, `รายได้เสริม 💡 #3b82f6`, `อื่น ๆ 📦 #6b7280 (fallback)`; `sortOrder` 10,20,30,...

`removeCategory`: อ่านหมวด → ถ้า `isFallback` คืน error `'ลบหมวด "อื่น ๆ" ไม่ได้'` → หา fallback ของ kind เดียวกัน → `update transactions set category_id = fallback.id where category_id = id` → `delete categories where id = id`. ข้อความ error อื่น ๆ ภาษาไทย

ทุกหน้าที่ใช้หมวด (Home, transactions, summary, settings) ต้องเรียก `ensureDefaultCategories(supabase)` ก่อน `listCategories` เพื่อให้ผู้ใช้ใหม่มีหมวดเสมอ

- [ ] **Step 4: Run ให้ผ่าน**

Run: `npm test` และ `npm run typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add default categories and category data layer"
```

---

### Task 6: Transactions — data layer + save/delete actions

**Files:**
- Create: `lib/data/transactions.ts`, `lib/actions/transactions.ts`, `tests/transaction-actions.test.ts`
- Modify: `lib/data/mappers.ts`

**Interfaces:**
- Consumes: `createServerSupabase()`, `validateTransactionDraft`, `fallbackCategory`, `Transaction`, `TransactionDraft`, `MonthlyTotals`
- Produces:
  - `listTransactionsForMonth(supabase, month: MonthKey): Promise<Transaction[]>`
  - `listMonthsTrend(supabase, endMonth: MonthKey, count = 6): Promise<Array<{ month: MonthKey; totals: MonthlyTotals }>>`
  - `listAllTransactionsWithCategory(supabase): Promise<Array<{ occurredOn: string; kind: Kind; amountSatang: number; categoryName: string; note: string | null }>>`
  - `mapTransactionRow(row: Record<string, unknown>): Transaction`
  - `saveTransaction(draft: TransactionDraft): Promise<{ ok: true } | { ok: false; error: string }>` — validate ฝั่ง server เสมอ; `draft.id` มี → update, ไม่มี → insert; สำเร็จแล้ว `revalidatePath('/')`, `revalidatePath('/summary')`, `revalidatePath('/transactions')`
  - `removeTransaction(id: string): Promise<{ ok: true } | { ok: false; error: string }>`

- [ ] **Step 1: เขียน failing test**

```ts
// ค่าสำคัญ
// saveTransaction({ kind, amount:'120.50', categoryId:'c1', occurredOn:'2026-12-08' }) → insert payload { kind, amount_satang: 12050, category_id:'c1', occurred_on:'2026-12-08', note:null }
// saveTransaction ที่มี id → update ไม่ใช่ insert
// amount '0' → { ok:false } และไม่เรียก insert/update
// removeTransaction('t1') → delete ถูกเรียกและ revalidatePath ถูกเรียก
```

- [ ] **Step 2: Run ให้ fail**

Run: `npm test -- tests/transaction-actions.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement**

`listTransactionsForMonth`: `gte('occurred_on', start).lt('occurred_on', endExclusive).order('occurred_on', { ascending: false }).order('created_at', { ascending: false })`.
`listMonthsTrend`: query ตั้งแต่ `monthRange(addMonths(endMonth, -(count-1))).start` ถึง `monthRange(endMonth).endExclusive` แล้ว group ด้วย `bangkokMonthKey` ใน JS; เดือนที่ไม่มีข้อมูลเติม 0.
`saveTransaction`: โหลด categories → `validateTransactionDraft` → insert/update → แปลง error Supabase เป็นข้อความไทยกลาง ๆ; วันที่/ยอดใช้ค่าที่ validate แล้วเท่านั้น

- [ ] **Step 4: Run ให้ผ่าน**

Run: `npm test` และ `npm run typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add transaction data layer and save/delete actions"
```

---

### Task 7: Home page + add transaction sheet

**Files:**
- Create: `app/page.tsx`, `components/month-view.tsx`, `components/add-transaction-sheet.tsx`, `components/transaction-list.tsx`, `components/transaction-item.tsx`, `components/summary-cards.tsx`, `components/bottom-nav.tsx`, `tests/components/add-transaction-sheet.test.tsx`, `tests/components/transaction-list.test.tsx`
- Modify: `app/layout.tsx` (bottom nav)

**Interfaces:**
- Consumes: `listCategories`, `ensureDefaultCategories`, `listTransactionsForMonth`, `summarize`, `formatSatang`, `saveTransaction`, `bangkokMonthKey`, `formatThaiMonth`
- Produces:
  - `MonthView({ month, categories, transactions, totals }: { month: MonthKey; categories: Category[]; transactions: Transaction[]; totals: MonthlyTotals })` — **client component** ถือ state เปิด/ปิด sheet และรายการที่กำลังแก้ไข (รับเฉพาะ props ที่ serialize ได้ ห้ามส่ง callback จาก server component)
  - `AddTransactionSheet({ categories, initial, open, onClose }: { categories: Category[]; initial?: Transaction | null; open: boolean; onClose: () => void })`
  - `TransactionList({ transactions, categories, onSelect }: { transactions: Transaction[]; categories: Category[]; onSelect?: (t: Transaction) => void })`
  - `SummaryCards({ totals }: { totals: MonthlyTotals })`

- [ ] **Step 1: เขียน failing component tests**

```tsx
// tests/components/add-transaction-sheet.test.tsx
// - พิมพ์ '0' แล้วกดบันทึก → แสดง 'จำนวนเงินต้องมากกว่า 0' และ saveTransaction ไม่ถูกเรียก
// - พิมพ์ '120.50', เลือกหมวดอาหาร, กดบันทึก → saveTransaction ถูกเรียกด้วย amountSatang 12050
// - ระหว่าง pending ปุ่มบันทึกมี disabled (กันกดซ้ำ)
// - saveTransaction คืน { ok:false } → แสดง error และค่าที่พิมพ์ยังอยู่
```

```tsx
// tests/components/transaction-list.test.tsx
// transactions = [] → เห็น 'ยังไม่มีรายการในเดือนนี้'
// มี 1 รายการรายจ่าย 120.50 → เห็นชื่อหมวด, '-120.50', วันที่
```

- [ ] **Step 2: Run ให้ fail**

Run: `npm test -- tests/components`
Expected: FAIL

- [ ] **Step 3: Implement**

`app/page.tsx` (server): `ensureDefaultCategories` → `listCategories` + `listTransactionsForMonth(bangkokMonthKey())` → ส่งให้ `<MonthView month={bangkokMonthKey()} categories=... transactions=... totals={summarize(...)} />`.
`month-view.tsx` (client): header เดือน + `SummaryCards` + `TransactionList` + FAB; ถือ state `sheet: { open: boolean; editing: Transaction | null }` แล้ว render `AddTransactionSheet` (จึงไม่มี callback ข้าม server→client boundary).
`add-transaction-sheet.tsx` (client): bottom sheet, แท็บรายจ่าย/รายรับ, input เงิน (`inputMode="decimal"`), chips หมวดเรียงตาม `sortOrder`, วันที่ default `bangkokToday()`, note, ปุ่มบันทึก disabled ระหว่าง `useTransition`; สลับ kind ให้เลือก `fallbackCategory` ของ kind ใหม่.
`transaction-item.tsx`: แสดง icon, ชื่อหมวด, `sign` + `formatSatang`, วันที่; แตะเรียก `onSelect` เปิด sheet โหมดแก้ไขพร้อมปุ่มลบ (เรียก `removeTransaction`).

- [ ] **Step 4: Run test + typecheck + build**

Run: `npm test && npm run typecheck && npm run build`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add home screen and quick transaction entry"
```

---

### Task 8: Monthly transaction list page

**Files:**
- Create: `app/transactions/page.tsx`, `components/month-switcher.tsx`, `tests/components/month-switcher.test.tsx`
- Modify: `lib/months.ts`, `components/month-view.tsx` (ถ้าต้องรับ props เพิ่ม)

**Interfaces:**
- Consumes: `isMonthKey`, `bangkokMonthKey`, `monthRange`, `addMonths`, `listTransactionsForMonth`, `MonthView`
- Produces: `resolveMonthParam(value: string | undefined, fallback: MonthKey): MonthKey` (อยู่ใน `lib/months.ts`); `MonthSwitcher({ month }: { month: MonthKey })` — ลิงก์ `◀` → `/transactions?month=<prev>`, `▶` → เดือนถัดไป (ไม่เกินเดือนปัจจุบัน)

- [ ] **Step 1: เขียน failing tests**

```ts
// resolveMonthParam('2026-11','2026-12') === '2026-11'
// resolveMonthParam('bad','2026-12') === '2026-12'
// resolveMonthParam(undefined,'2026-12') === '2026-12'
```

```tsx
// MonthSwitcher: เดือน '2026-12' → ลิงก์ prev มี href='/transactions?month=2026-11', และไม่มีลิงก์ next ไปอนาคต
```

- [ ] **Step 2: Run ให้ fail**

Run: `npm test -- tests/components/month-switcher.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement**

`app/transactions/page.tsx`: อ่าน `searchParams.month` → `resolveMonthParam` → โหลดรายการเดือนนั้น + categories → แสดง `MonthSwitcher` + `<MonthView month={month} ... />` (ใช้ซ้ำจากหน้าหลัก; FAB ใน MonthView เปิด sheet เพิ่มรายการ โดย default วันที่ = วันที่ 1 ของเดือนที่ดู ถ้าไม่ใช่เดือนปัจจุบัน).

- [ ] **Step 4: Run test + typecheck**

Run: `npm test && npm run typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add monthly transaction list"
```

---

### Task 9: Monthly summary dashboard

**Files:**
- Create: `lib/domain/summary.ts`, `app/summary/page.tsx`, `components/category-breakdown.tsx`, `components/trend-chart.tsx`, `tests/summary.test.ts`
- Modify: `components/summary-cards.tsx` (ถ้าต้องใช้ซ้ำ)

**Interfaces:**
- Consumes: `Transaction`, `Category`, `MonthlyTotals`, `listTransactionsForMonth`, `listMonthsTrend`, `formatSatang`, `formatThaiMonth`, `monthRange`
- Produces:
  - `summarize(transactions: Pick<Transaction, 'kind' | 'amountSatang'>[]): MonthlyTotals`
  - `categoryBreakdown(transactions: Transaction[], categories: Category[]): Array<{ categoryId: string; name: string; icon: string; color: string; totalSatang: number; percent: number }>`
  - `CategoryBreakdown({ rows, expenseTotal })`, `TrendChart({ points }: { points: Array<{ month: MonthKey; totals: MonthlyTotals }> })`

- [ ] **Step 1: เขียน failing tests**

```ts
// summarize([]) === { incomeSatang: 0, expenseSatang: 0, balanceSatang: 0 }
// summarize([income 3500000, expense 1200000]) === { incomeSatang:3500000, expenseSatang:1200000, balanceSatang:2300000 }
// categoryBreakdown([], []) === []
// categoryBreakdown รายจ่าย 2 หมวด (4000,1000) → rows เรียงมาก→น้อย, percent 80 และ 20, income ไม่ถูกนับ
// รายจ่ายรวม 0 → percent 0 ทุกแถว ไม่มี NaN
// รายการที่ categoryId ไม่รู้จัก → รวมใน bucket 'อื่น ๆ' (ถ้ามีใน categories) หรือ name 'ไม่ระบุ'
```

- [ ] **Step 2: Run ให้ fail**

Run: `npm test -- tests/summary.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement**

`app/summary/page.tsx`: เดือนจาก `searchParams.month` (default ปัจจุบัน) → โหลด transactions, categories, trend 6 เดือน → `SummaryCards` + `CategoryBreakdown` (แท่ง % ใช้สีหมวด) + `TrendChart` (Recharts BarChart, client) + ลิงก์ **"ดูรายการเดือนนี้"** → `/transactions?month=<month>`.
`categoryBreakdown`: นับเฉพาะ `kind === 'expense'`; percent = `total / expenseTotal * 100` (ปัด 1 ตำแหน่ง, 0 ถ้า total 0); เรียง total มาก→น้อย.

- [ ] **Step 4: Run test + typecheck + build**

Run: `npm test && npm run typecheck && npm run build`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add monthly summary dashboard"
```

---

### Task 10: Settings, category management, CSV export, sign out

**Files:**
- Create: `app/settings/page.tsx`, `app/settings/category-manager.tsx`, `app/settings/export/route.ts`, `lib/csv.ts`, `tests/csv.test.ts`, `tests/category-actions.test.ts` (เพิ่มกรณีทดสอบ)
- Modify: `lib/actions/categories.ts` (ถ้าต้องเพิ่ม action), `lib/actions/auth.ts` (ถ้าต้องปรับ `signOut`)

**Interfaces:**
- Consumes: `listCategories`, `saveCategory`, `removeCategory`, `reorderCategories`, `listAllTransactionsWithCategory`, `signOut`
- Produces:
  - `toTransactionsCsv(rows: Array<{ occurredOn: string; kind: Kind; amountSatang: number; categoryName: string; note: string | null }>): string`
  - `GET /settings/export` → `text/csv; charset=utf-8` แนบไฟล์ `transactions-YYYY-MM-DD.csv`

- [ ] **Step 1: เขียน failing test**

```ts
// tests/csv.test.ts
expect(toTransactionsCsv([{ occurredOn: '2026-12-08', kind: 'expense', amountSatang: 12050, categoryName: 'อาหาร', note: 'ข้าว, กาแฟ' }]))
  .toBe('\uFEFFวันที่,ชนิด,จำนวนเงิน,หมวด,โน้ต\n2026-12-08,รายจ่าย,120.50,อาหาร,"ข้าว, กาแฟ"');
expect(toTransactionsCsv([])).toBe('\uFEFFวันที่,ชนิด,จำนวนเงิน,หมวด,โน้ต\n');
// note ที่มี " ต้อง escape เป็น ""
```

- [ ] **Step 2: Run ให้ fail**

Run: `npm test -- tests/csv.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement**

`lib/csv.ts`: BOM นำหน้า, header ตามด้านบน, แปลง `kind` เป็น `รายรับ`/`รายจ่าย`, จำนวนเงิน `(satang/100).toFixed(2)`, escape ด้วย quote เมื่อมี `,`, `"`, `\n` และ double quote ภายใน.
`app/settings/page.tsx`: รายการหมวดแยก kind, ปุ่มเลื่อนขึ้น/ลง (คำนวณ array แล้วเรียก `reorderCategories`), ฟอร์มเพิ่ม/แก้ชื่อ+icon+สี, ปุ่มลบ (เตือนว่าจะย้ายรายการไป "อื่น ๆ"), ลิงก์ดาวน์โหลด CSV, ปุ่มออกจากระบบ.
`export/route.ts`: query ผ่าน supabase server, ประกอบ CSV, คืน `new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="transactions-...csv"' } })

- [ ] **Step 4: Run test + typecheck + build**

Run: `npm test && npm run typecheck && npm run build`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add settings, category management and CSV export"
```

---

### Task 11: PWA (manifest, icons, service worker)

**Files:**
- Create: `app/manifest.ts`, `public/sw.js`, `public/icons/icon.png`, `public/icons/icon-512.png`, `public/icons/apple-touch-icon.png`, `scripts/generate-icons.mjs`, `components/pwa-register.tsx`, `app/offline/page.tsx`
- Modify: `app/layout.tsx` (metadata, themeColor, register), `.gitignore` (ไม่ต้อง)

**Interfaces:**
- Consumes: —
- Produces: manifest ที่ติดตั้งได้ (`name`, `short_name`, `start_url: '/'`, `display: 'standalone'`, icons 192/512 maskable), service worker cache version `expense-tracker-v1`

- [ ] **Step 1: สร้างไอคอน**

ติดตั้ง `npm i -D sharp` แล้วสร้าง `scripts/generate-icons.mjs` ใช้ sharp สร้าง PNG 192/512/180 จาก SVG ง่าย ๆ (พื้นหลัง색 `#10b981` + ตัวอักษร/รูปกระเป๋า) — รัน `node scripts/generate-icons.mjs` แล้ว commit ไฟล์ PNG

- [ ] **Step 2: Implement manifest + metadata**

`app/manifest.ts` คืน `MetadataRoute.Manifest` ตามด้านบน; `app/layout.tsx` ตั้ง `themeColor: '#10b981'`, `appleWebApp: { capable: true, title: 'รายรับรายจ่าย' }`, `<link rel="apple-touch-icon">`

- [ ] **Step 3: Implement service worker + register**

`public/sw.js`: `install` → cache `['/', '/offline', '/manifest.webmanifest']`; `fetch` → navigation ใช้ network-first แล้ว fallback `/offline`; asset ใช้ cache-first; `activate` ลบ cache เก่า. `pwa-register.tsx` ลงทะเบียน `/sw.js` ตอน `load` (เฉพาะ production)

- [ ] **Step 4: Verify PWA**

Run: `npm run build && npm start` แล้ว:
```bash
curl -s localhost:3000/manifest.webmanifest | head -c 300
curl -sI localhost:3000/sw.js | head -1
```
Expected: manifest มี `"display":"standalone"` และ icons 2 ขนาด; `/sw.js` คืน `200`; เปิดด้วย Chrome DevTools → Application → Manifest ไม่มี error ติดตั้งได้

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add installable PWA with offline fallback"
```

---

### Task 12: Deploy + acceptance verification

**Files:**
- Modify: `README.md` (ขั้นตอน deploy/ตั้งค่า), `.env.example` (ถ้าจำเป็น)

**Interfaces:**
- Consumes: ทุก task ก่อนหน้า
- Produces: แอปทำงานจริงบน Vercel + Supabase พร้อมผู้ใช้เดียว

- [ ] **Step 1: ตั้งค่า Supabase (ops)**

ใช้ Supabase project ที่สร้างใน Task 3 → Authentication: ปิด "Allow new users to sign up", เพิ่มผู้ใช้อีเมลเจ้าของ (auto-confirm), ตั้ง Site URL เป็นโดเมน Vercel

- [ ] **Step 2: ตั้งค่า Vercel**

Import repo → ใส่ env `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` → deploy

- [ ] **Step 3: ตรวจ acceptance 9 ข้อ**

1. เปิดจากไอคอนหน้าจอโฮม → บันทึกรายจ่ายภายใน ≤ 10 วินาที
2. ยอดรับ/จ่าย/คงเหลือเดือนปัจจุบันตรงกับผลรวมรายการ
3. เลื่อนเดือน + เปิดรายการเดือนเก่า + แก้/ลบได้
4. ยอดแยกหมวดรวมเท่ารายจ่ายรวม, "อื่น ๆ" ปรากฏเมื่อมีรายการ
5. แก้/ลบแล้วยอดอัปเดต; สลับชนิดแล้วหมวดเป็น "อื่น ๆ" ของชนิดใหม่
6. ติดตั้งลงหน้าจอโฮมได้
7. ปิด/เปิดแอปและล็อกอิน OTP ใหม่แล้วข้อมูลยังอยู่
8. ไฟล์ CSV เปิดใน Excel/Google Sheets ได้ (ภาษาไทยไม่เพี้ยน)
9. UI ไทย, THB, จอ 375px ใช้งานมือเดียวได้ ไม่ล้น

- [ ] **Step 4: Commit เอกสาร**

```bash
git add -A && git commit -m "docs: add deployment and acceptance guide"
```

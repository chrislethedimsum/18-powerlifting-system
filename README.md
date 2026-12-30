# 18 POWERLIFTING — "THE SYSTEM" COACHING PLATFORM

Nền tảng online coaching lấy cảm hứng từ **The System (Solo Leveling)** cho thương hiệu **18 Powerlifting**, tối ưu mobile 1 tay cho học viên và desktop command center cho Coach.

## Tech Stack
- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Lucide Icons, Recharts, `html-to-image`, Zod
- **Backend / Database:** Supabase (Auth, PostgreSQL + RLS trên 14 bảng, Private Storage bucket `progress-photos`)
- **Internal Rule Engines:** `src/lib/engine/` (không sử dụng AI/Gemini ngoài)

## Cấu trúc thư mục

```text
.
├── public/                       # Static assets (logo, hình ảnh dùng chung)
├── src/
│   ├── app/
│   │   ├── (auth)/login/         # Trang đăng nhập Hunter / Coach
│   │   ├── (public)/awakening/   # Onboarding học viên mới
│   │   ├── (hunter)/             # Giao diện học viên (Status, Quests, Check-in, Leaderboard, Card, Profile)
│   │   ├── (coach)/coach/        # Coach Command Center (Hunters, Templates)
│   │   ├── api/                  # Route handlers (generate-week, save-week, signed-url)
│   │   ├── auth/callback/        # Supabase OAuth / Auth callback
│   │   ├── globals.css
│   │   └── layout.tsx
│   ├── components/
│   │   ├── coach/                # Components dành cho Coach Command Center
│   │   ├── hunter/               # Components dành cho học viên
│   │   └── system-ui/            # UI primitives & toast provider
│   ├── lib/
│   │   ├── auth/                 # Session & role helpers
│   │   ├── data/                 # Truy vấn dữ liệu phía server
│   │   ├── engine/               # Rule engines & unit tests (__tests__/)
│   │   ├── supabase/             # Supabase client, server & proxy helpers
│   │   └── types/                # Domain & Supabase TypeScript types
│   └── proxy.ts                  # Route protection / auth proxy
├── supabase/
│   ├── migrations/
│   │   ├── 0001_initial_schema.sql
│   │   ├── 0002_rls_functions_and_storage.sql
│   │   ├── 0003_seed_templates.sql
│   │   ├── 0004_secure_atomic_week_writes.sql
│   │   ├── 0005_explicit_api_grants.sql
│   │   └── 0006_complete_coach_workflows.sql
│   └── seed.sql                  # Script mẫu nâng quyền Coach & dữ liệu tham khảo
├── .env.example                  # Mẫu biến môi trường (sao chép sang .env.local)
├── eslint.config.mjs
├── next.config.ts
├── package.json
└── tsconfig.json
```

## Cài đặt & Khởi chạy

1. Cài dependencies:
   ```bash
   npm install
   ```
2. Tạo file biến môi trường và điền thông tin Supabase của bạn:
   ```bash
   cp .env.example .env.local
   ```
3. Áp dụng toàn bộ migration trong `supabase/migrations/` theo thứ tự tên file, từ `0001` đến `0006`, trên Supabase project của bạn (qua Supabase CLI hoặc SQL Editor). Nếu đã chạy các migration trước đó, chỉ chạy các file còn thiếu. Migration `0004` bảo vệ quyền và lưu giáo án bằng transaction; `0005` cấp quyền Data API cho các project mới; `0006` bổ sung thao tác từ chối hồ sơ và đổi quyền Assistant, ngăn duyệt trùng và yêu cầu ghi log/check-in/ảnh qua RPC.
4. Chạy unit tests cho Rule Engine:
   ```bash
   npm test
   ```
5. Chạy dev server:
   ```bash
   npm run dev
   ```

Kiểm thử database bằng `npm run test:db` (cần PostgreSQL 16+ với `initdb`, `pg_ctl`, `psql` trong PATH hoặc biến `PG_BIN` trỏ tới thư mục chứa chúng). Lệnh tạo một database tạm với các schema Auth/Storage tối thiểu, chạy toàn bộ migration và kiểm thử quyền, bảo toàn log tập, rollback khi lỗi. Database tạm được dọn sau khi chạy; không kết nối Supabase thật.

## Triển khai Netlify

Khai báo `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` và `NEXT_PUBLIC_APP_URL` trong Netlify Environment variables trước khi build, cho cả build và runtime. App dùng publishable key qua Supabase Data API; secret key và mật khẩu PostgreSQL không cần đưa lên Netlify.

Chỉ đặt cấu hình của app trong `.env` / `.env.local`: Next.js Runtime của Netlify có thể đóng gói các file này vào server function. Nếu cần giữ mật khẩu database trên máy để quản trị, dùng file riêng như `.env.database.local` (được Git bỏ qua, không tự nạp vào app).

Chạy các migration trước khi deploy app. File `supabase/config.toml` quản lý Site URL và callback URL của Supabase Auth cho production và localhost. Khi đổi tên miền, cập nhật các URL này rồi dùng `supabase config diff --remote=<PROJECT_REF>` để kiểm tra và `supabase config push --remote=<PROJECT_REF>` để áp dụng.

Với Netlify CLI, liên kết site bằng `netlify link` trước, hoặc chỉ định `--site <SITE_ID>` khi deploy. Dùng `netlify deploy --prod --context production --site <SITE_ID>` để build và xuất bản production.

## Thiết lập tài khoản Head Coach đầu tiên
Trang `/login` nhận email của học viên hoặc username do quản trị viên tạo. Với tài khoản username, tạo Supabase Auth user có địa chỉ `<username>@accounts.18powerlifting.invalid`, xác nhận sẵn email và đặt tên hiển thị trong metadata `full_name`. Đây là địa chỉ nội bộ không nhận email; khi cần khôi phục mật khẩu, quản trị viên phải cập nhật tài khoản qua Supabase. Username dùng chữ thường, số, dấu chấm, gạch dưới hoặc gạch ngang, dài 3–64 ký tự và bắt đầu bằng chữ/số. Tài khoản học viên đăng ký bằng email tại `/awakening` vẫn dùng email của mình.

1. Vào **Supabase Dashboard → Authentication → Users → Add User** (tạo tài khoản email/mật khẩu cho Coach và tích chọn *Auto Confirm User*).
   - *Khuyến nghị:* Trong **Authentication → Providers → Email**, có thể tắt **Confirm email** nếu muốn học viên đăng ký qua `/awakening` đăng nhập được ngay mà không cần xác nhận email.
2. Trong **Supabase SQL Editor**, chạy lệnh sau với UUID của Coach vừa tạo (tham khảo thêm trong `supabase/seed.sql`):
   ```sql
   update public.profiles
   set role = 'head_coach', onboarding_status = 'approved'
   where id = '<COACH_USER_UUID>';
   ```
3. Đăng nhập tại `/login` để vào **Coach Command Center (`/coach`)**, copy link `/awakening` gửi học viên, duyệt Onboarding, tạo/publish giáo án từng tuần, và cấp quyền `assistant_coach` nếu cần.

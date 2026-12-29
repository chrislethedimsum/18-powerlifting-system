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
│   │   └── 0003_seed_templates.sql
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
3. Áp dụng các migration trong `supabase/migrations/` theo thứ tự `0001` → `0002` → `0003` trên Supabase project của bạn (qua Supabase CLI hoặc SQL Editor).
4. Chạy unit tests cho Rule Engine:
   ```bash
   npm test
   ```
5. Chạy dev server:
   ```bash
   npm run dev
   ```

## Thiết lập tài khoản Head Coach đầu tiên
1. Vào **Supabase Dashboard → Authentication → Users → Add User** (tạo tài khoản email/mật khẩu cho Coach và tích chọn *Auto Confirm User*).
   - *Khuyến nghị:* Trong **Authentication → Providers → Email**, có thể tắt **Confirm email** nếu muốn học viên đăng ký qua `/awakening` đăng nhập được ngay mà không cần xác nhận email.
2. Trong **Supabase SQL Editor**, chạy lệnh sau với UUID của Coach vừa tạo (tham khảo thêm trong `supabase/seed.sql`):
   ```sql
   update public.profiles
   set role = 'head_coach', onboarding_status = 'approved'
   where id = '<COACH_USER_UUID>';
   ```
3. Đăng nhập tại `/login` để vào **Coach Command Center (`/coach`)**, copy link `/awakening` gửi học viên, duyệt Onboarding, tạo/publish giáo án từng tuần, và cấp quyền `assistant_coach` nếu cần.

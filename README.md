# 🎾 MH' Pickleball Open 2027 — Thiệp mời & quản lý giải

**Stack:** Next.js 15 · Supabase (Postgres) · Tailwind CSS v4 · Vercel

## Tính năng

**Khách (tối ưu cho iPhone 18 Pro Max, co giãn đúng tỉ lệ trên mọi điện thoại)**
- Mỗi khách một link riêng `/i/<slug>`, hiện tên sau chữ “hey …”
- RSVP: Có tham gia → hỏi đã có partner chưa → có: điền tên partner / chưa: ban tổ chức ghép cặp
- Không tham gia → lời nhắn mong khách sắp xếp được, có nút sửa câu trả lời
- Tham gia → tạo **vé check-in có mã QR** (lưu được vào Ảnh)
- `/bracket`: trang công khai xem nhánh đấu trực tiếp (tự cập nhật 20 giây/lần)

**Admin (`/admin`)**
- Tài khoản riêng (nhiều tài khoản), giới hạn phiên đăng nhập, khoá khi nhập sai nhiều lần
- ✉️ Khách mời: thêm hàng loạt, sửa, xoá, copy link / lời mời, lọc, sắp xếp, theo dõi đã mở thiệp
- 📷 Quét QR: quét bằng camera ngay trên web; hoặc mở **Camera iPhone** quét thẳng
- ✅ Check-in: danh sách đã tới / chưa tới / tới không báo trước, check-in thủ công
- 🏆 Giải đấu: ghép đội (partner + ngẫu nhiên) từ người đã check-in → bốc thăm nhánh loại trực tiếp,
  số đội lẻ thì **ngẫu nhiên chọn đội đặc cách**, bấm chọn đội thắng → tự vào vòng sau
- 👤 Tài khoản: thêm/xoá tài khoản, đổi mật khẩu, đăng xuất thiết bị

## Thay ảnh & nội dung

| Muốn sửa | File |
|---|---|
| Ngày giờ, địa điểm, link bản đồ, timeline, lời mời | `src/lib/event.ts` |
| Ảnh nền + khung viền | `public/bg.jpg` |
| Logo MH' Pickleball Open 2027 | `public/logo.png` |
| Ảnh preview khi gửi link qua Zalo/Messenger | `public/og.jpg` (1200×630) |
| Kích thước, khoảng cách trên thiệp | `src/components/invite/invite.css` |

> Các file ảnh hiện tại là **ảnh mẫu cắt từ bản thiết kế**. Hãy thay bằng ảnh gốc của bạn:
> - **`bg.jpg`**: export frame nền (sọc xanh + viền lượn sóng + nơ) **không có chữ**, cùng tỉ lệ thiết kế
>   (rộng : cao ≈ 1186 : 2577, ví dụ 1320×2868). Khung được cắt theo tỉ lệ: trên 6.4%, trái/phải 8%, dưới 6.5%.
>   Nếu khung của bạn dày/mỏng khác, chỉnh `border-image-slice` trong `invite.css`.
> - **`logo.png`**: PNG nền trong suốt. Độ rộng logo trên thiệp chỉnh ở `.inv-logo { width }`.

## Cài đặt & chạy

1. **Supabase**: tạo project → SQL Editor → dán toàn bộ `supabase/schema.sql` → Run
2. `npm install` → `cp .env.example .env.local` → điền giá trị
3. `npm run dev` → mở http://localhost:3000/admin, đăng nhập bằng `ADMIN_USERNAME` / `ADMIN_PASSWORD`
   (lần đầu sẽ tự tạo tài khoản; sau đó đổi mật khẩu trong tab Tài khoản)
4. Đẩy lên GitHub → import vào Vercel → thêm biến môi trường → Deploy
   → sửa `NEXT_PUBLIC_SITE_URL` thành domain thật (kiểu **Config**) → Redeploy

**Quét QR bằng camera cần https** — chạy trên Vercel là có sẵn. Ở máy tính, `localhost` vẫn dùng được.

## Biến môi trường

| Tên | Kiểu trên Vercel | Ý nghĩa |
|---|---|---|
| `SUPABASE_URL` | Secret/Config | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | Secret key — không được public |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | **Secret** | Tài khoản admin đầu tiên |
| `NEXT_PUBLIC_SITE_URL` | **Config** | Domain thật, vd `https://mhpickleball.vercel.app` |
| `SESSION_MAX_HOURS`, `SESSION_IDLE_MINUTES`, `SESSION_MAX_DEVICES`, `LOGIN_MAX_ATTEMPTS`, `LOGIN_LOCK_MINUTES` | Config | (Tuỳ chọn) giới hạn phiên |

## Ngày sự kiện

1. Người phụ check-in đăng nhập bằng tài khoản riêng (tạo ở tab Tài khoản)
2. Khách đưa vé QR → tab **Quét QR** (hoặc Camera iPhone) → màn hình xanh = OK
3. Gần giờ đấu: tab **Giải đấu** → “Ghép đội tự động” → kiểm tra → “Tạo nhánh đấu”
4. Người tới muộn: check-in → “Ghép thêm người mới tới” → “Bốc thăm lại”
5. Mở `/bracket` trên TV/điện thoại cho khách xem; bấm chọn đội thắng trong admin

## Bảo mật
- Mọi bảng bật RLS, không có policy → chỉ server (service_role) truy cập
- Mật khẩu băm bằng scrypt; token phiên chỉ lưu mã băm; đăng xuất/hết hạn là mất hiệu lực ngay
- Link QR (`/admin/c/<mã>`) chỉ check-in được khi người quét **đã đăng nhập admin**
- Trang có `noindex`, Google không index thiệp

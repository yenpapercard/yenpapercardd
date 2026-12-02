# YÊN Paper & Card – All-in-One Event Ecosystem

> **Slogan:** *Lưu giữ khoảnh khắc, gửi trao lời yêu thương.*  
> **Dự án khởi nghiệp sinh viên Đại học Văn Lang** – Nền tảng thiệp mời điện tử, thiệp in giấy mỹ thuật và quản lý sự kiện toàn diện (Trước tiệc – Sát ngày tiệc – Sau tiệc).

---

## 1. Kiến trúc công nghệ
- **Frontend:** React 18 (`public/vendor/react.production.min.js`, `react-dom.production.min.js`, `htm.umd.js`), PWA (`manifest.json`, `sw.js`), SVG Card Renderer & Interactive SVG Charts.
- **Backend:** Ruby HTTP Server (`server.rb`) chạy trực tiếp trên macOS (không cần cài thêm thư viện ngoài).
- **Cơ sở dữ liệu:** SQLite 3 (`data/yen_ecosystem.db`) khởi tạo tự động qua `server/db.rb` và `server/seed.rb`.
- **Nhập / Xuất Excel (.xlsx):** Bộ xử lý OOXML thuần (`server/excel.rb`) tương thích trực tiếp Microsoft Excel trên MacBook & Apple Numbers.
- **Bảo mật:** Mật khẩu băm PBKDF2-SHA256 + salt ngẫu nhiên, phiên đăng nhập cookie `HttpOnly` ký HMAC-SHA256, phân quyền phía máy chủ (`admin` / `host`). Thông tin đăng nhập nội bộ lưu riêng trong `.env.local` (được `.gitignore`, **không đưa vào mã nguồn công khai**).

---

## 2. Ba cách chạy & triển khai dự án

### Cách A: Mở nhanh giao diện từ Finder (Static Preview)
Nhấn đúp vào tệp `index.html` ngay tại thư mục gốc để xem trước toàn bộ 4 trang công khai, 15 mẫu thiệp, trình Tự thiết kế và thiệp RSVP mẫu (`#/invite/guest-demo-01`).

### Cách B: Đăng tải lên GitHub & bật GitHub Pages (Hoàn chỉnh)
1. Tải toàn bộ thư mục dự án lên repository GitHub của bạn (tệp `.gitignore` đã tự động loại trừ `.env.local` và `data/*.db` để không lộ mật khẩu/dữ liệu riêng tư; tệp `.nojekyll` đã được tạo sẵn ở thư mục gốc).
2. Vào **Settings → Pages** trên GitHub, chọn **Deploy from a branch**, Branch: `main`, Folder: `/ (root)` → **Save**.
3. Sau ~1 phút, GitHub Pages sẽ phát hành website tại `https://<ten-tai-khoan>.github.io/<ten-repo>/`.
*(Lưu ý: Trên GitHub Pages tĩnh không có máy chủ Ruby nên các chức năng cần bảo mật máy chủ như Đăng nhập quản trị, Hệ sinh thái sự kiện và Dashboard Tài chính sẽ cần chạy Cách C ở dưới.)*

### Cách C: Chạy đầy đủ Full-stack (Backend Ruby + CSDL SQLite) trên MacBook

### Bước 1: Mở Terminal trên MacBook
Mở ứng dụng **Terminal** (hoặc iTerm2) và di chuyển vào thư mục dự án:
```bash
cd ~/Downloads/"yenpaper&card"
```

### Bước 2: Khởi động website bằng một lệnh
```bash
./start.sh
```
*(Hoặc chạy trực tiếp: `ruby server.rb`)*

Khi khởi chạy lần đầu, hệ thống sẽ tự động:
1. Tạo cơ sở dữ liệu mẫu thuyết trình tại `data/yen_ecosystem.db`.
2. Sinh tệp `.env.local` chứa tài khoản & mật khẩu khởi tạo ngẫu nhiên cho **Quản trị viên (Admin)** và **Chủ tiệc mẫu (Host)**.

### Bước 3: Mở trình duyệt
Truy cập địa chỉ:
- **http://127.0.0.1:8080** (hoặc **http://localhost:8080**)

### Bước 4: Xem tài khoản đăng nhập cục bộ để thuyết trình
Mở tệp `.env.local` (chỉ nằm trên máy của bạn) bằng lệnh:
```bash
cat .env.local
```
Dùng `YEN_ADMIN_USERNAME` / `YEN_ADMIN_PASSWORD` để xem cả **Dashboard Tài chính & Kinh doanh** lẫn **Hệ sinh thái sự kiện**, hoặc `YEN_HOST_USERNAME` / `YEN_HOST_PASSWORD` để trải nghiệm quyền **Chủ sự kiện**.

---

## 3. Các luồng trải nghiệm chính khi thuyết trình
1. **4 trang công khai:** `Trang chủ`, `Mẫu thiệp` (15 mẫu, lọc 5 dịp & 5 phong cách), `Tự thiết kế` (bố cục 3 cột, tải ảnh, nhập Excel cá nhân hóa tên khách, lưu & đặt hàng), `Hướng dẫn` (8 bước & 6 FAQ).
2. **Thiệp cá nhân hóa & RSVP thân thiện người lớn tuổi:** Truy cập `/#/invite/guest-demo-01` (không cần đăng nhập, hai nút lớn **THAM DỰ** / **KHÔNG THAM DỰ**, cập nhật không trùng lặp).
3. **Hệ sinh thái All-in-One (`/ecosystem`):**
   - *Trước tiệc:* Bảng khách mời, biểu đồ RSVP, nhập/xuất `.xlsx`, copy link riêng từng khách.
   - *Sát ngày tiệc:* Soạn nhắc lịch trước 2 ngày & 1 ngày (hiển thị rõ trạng thái Demo chưa tích hợp API thật), tính số bàn dự kiến & bàn dự phòng.
   - *Sau tiệc:* Sổ tay tiền mừng & quà tặng bảo mật, quản lý nhắc lịch đáp lễ, xuất `.xlsx`.
4. **Trang Dữ liệu Kinh doanh riêng tư (`/admin`):** Ẩn khỏi menu công khai, chỉ tài khoản `admin` truy cập được, hiển thị đầy đủ số liệu tài chính (vốn 50.000.000đ, chi phí cố định 4.305.150đ/tháng, 6 sản phẩm, 5 biểu đồ, B2B đối tác & xuất báo cáo Excel).

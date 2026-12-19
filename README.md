# ⛵ Vượt Biển Leo Hải Đăng 🗼

Web game bốc thăm giật giải cho sự kiện nội bộ: thí sinh **vượt biển** (thuyền buồm / ca nô / sinh vật biển), lên bờ rồi **leo bậc thang lên đỉnh hải đăng** để chạm đích giật quà! 100% chạy phía client (Vite + React + TypeScript + Tailwind + HTML5 Canvas), dữ liệu lưu `localStorage`.

## Chạy local

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build ra dist/
npm run preview    # xem thử bản build
```

Yêu cầu Node.js ≥ 18.

## Deploy lên Vercel

**Cách 1 – qua GitHub:** push repo → vercel.com → *Add New Project* → import repo. Vercel tự nhận Vite (build `npm run build`, output `dist`; đã có sẵn `vercel.json`).

**Cách 2 – CLI:**
```bash
npm i -g vercel
vercel --prod
```

> Lưu ý: khi mở bằng `localhost`, link QR sẽ mặc định là `localhost` nên điện thoại khác không truy cập được. Bạn có thể sửa **Link gốc tạo QR** sang địa chỉ IP LAN (VD: `http://10.20.32.35:5173`) để test cùng Wi-Fi, hoặc deploy lên Vercel để tự dùng domain thật.

## Tính năng chính

1. **Nhập danh sách thí sinh**
   - Dán nhiều dòng hoặc phân tách bằng `,`, `;`, tab; tải file `.csv` / `.txt`. Hỗ trợ `NV001` hoặc `NV001 - Tên - Phòng ban`.
   - Tự trim, bỏ dòng trống, lọc trùng lặp. Có nút *Nạp mẫu (20)* và *Xóa tất cả*.
2. **Tạo mã QR phòng đua để người ngoài quét tự đặt tên tham gia**
   - Host tạo mã phòng riêng (VD: `HD-7A2K`), có thể bấm **Phóng to chiếu TV** ngay trên Sảnh chờ hoặc trong **Setup → Tay đua & Mã QR**, tải ảnh PNG hoặc copy link.
   - Người chơi dùng điện thoại quét QR → mở trang nhập **Tên hiển thị** (bắt buộc), **Mã NV** & **Phòng ban** (tùy chọn) → bấm tham gia là tên nhảy trực tiếp lên màn hình chính kèm âm báo và ACK xác nhận về điện thoại.
   - Khi cuộc đua bắt đầu / kết thúc, điện thoại người chơi tự cập nhật trạng thái và báo kết quả trúng thưởng (kèm hình nhân vật ôm quà!).
   - Giao tiếp realtime 100% phía client bằng **MQTT qua WSS** (tự fallback giữa `broker.emqx.io` và `broker.hivemq.com`) + **BroadcastChannel** (test 2 tab ngay trên cùng trình duyệt kể cả khi offline). Không cần backend hay cấu hình API key.
   - *Lưu ý bảo mật:* broker công khai chỉ dùng cho sự kiện vui nội bộ (topic có thêm token ngẫu nhiên, input được lọc ký tự phân tách/độ dài). Không gửi dữ liệu nhạy cảm.
3. **Giải thưởng mặc định & tùy chỉnh linh hoạt**
   - Giải Nhất: **Chai rượu quý** (`🍾`, ×1)
   - Giải Nhì: **Thùng bia Heineken** (`🍺`, ×1)
   - Giải Ba: **Chai rượu gạo** (`🍶`, ×1)
   - Giải Khuyến Khích: **Phần quà may mắn** (`🎁`, ×5 — chỉnh số lượng bao nhiêu tùy thích, hoặc thêm giải mới)
   - 2 chế độ chia giải: **1 chặng đua chia tất cả giải** (mặc định) hoặc **mỗi giải một chặng riêng**.
4. **Đường đua vượt biển → leo hải đăng**
   - Chặng 1 (0–72%): **vượt biển** với sóng nước, buồm xa, hải âu, sự kiện sóng lớn / cá mập / mắc neo / gió thuận căng buồm.
   - Chặng 2 (76–100%): lên bãi cát rồi **leo bậc thang đá lên đỉnh hải đăng** (có đèn xoay quét sáng và 3 phần thưởng chờ sẵn trên đỉnh), sự kiện trượt vỏ chuối / hết hơi / đá lăn / bứt tốc phút cuối.
   - Khi về đích: pháo giấy + **bục vinh danh Top 3** với hình nhân vật **ôm chai rượu quý / thùng bia Heineken / bầu rượu gạo**, cùng danh sách giải Khuyến Khích. Có nút **Vắng mặt – bốc người kế** (tự bù bằng người về đích tiếp theo), **Hoàn tác**, **Xuất CSV** (có thêm cột *Phần quà*).

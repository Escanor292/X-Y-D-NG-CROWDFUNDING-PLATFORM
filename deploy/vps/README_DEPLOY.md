# Deploy TuTe Fund lên VPS

Tài liệu này mô tả cách đưa nền tảng lên VPS và cách để **chỉ cần push code lên GitHub là VPS tự cập nhật**.

## 0. Cấu trúc

```
deploy/vps/
├── bootstrap.sh            # Cài lần đầu trên VPS mới (Docker + clone + .env + timer)
├── update.sh               # Pull commit mới nhất + build lại container
├── deploy.sh               # Build lại từ code đang có (không cần git)
├── install-autoupdate.sh   # Cài/gỡ timer tự cập nhật từ GitHub
├── install-cron.sh         # Cài cron gọi các job /api/cron/* trên VPS
└── github-actions-deploy.yml.example  # (Tuỳ chọn) deploy ngay khi push, thay cho timer
```

Repo này là bản sạch: chỉ gồm mã nguồn cần để build và chạy (không test, không tài liệu đồ án, không công cụ AI, không ảnh chụp, không `node_modules`). Mọi thứ cần cho VPS đều nằm trong `deploy/`, `Dockerfile`, `docker-compose.yml` và `.env.example`.

## 1. Cài lần đầu trên VPS

Yêu cầu: VPS Ubuntu/Debian 22.04+, đã trỏ được tới SQL Server.

```bash
# Trên VPS
curl -fsSL https://raw.githubusercontent.com/Escanor292/X-Y-D-NG-CROWDFUNDING-PLATFORM/main/deploy/vps/bootstrap.sh -o bootstrap.sh
sudo bash bootstrap.sh
```

Script sẽ:
1. Cài Docker nếu chưa có.
2. Clone repo `Escanor292/X-Y-D-NG-CROWDFUNDING-PLATFORM` về `/opt/tute-fund` (đổi bằng biến `APP_DIR=/duong/dan`).
3. Tạo `/opt/tute-fund/.env` từ `.env.example` (nếu chưa có).
4. Build và chạy bản đầu tiên.
5. Cài `systemd timer` kiểm tra GitHub mỗi 120 giây.

Sau bước 3, **điền `.env` thật** rồi chạy lại `sudo bash /opt/tute-fund/deploy/vps/update.sh`.
Bước cuối: cài cron cho các job định kỳ (mục 3).

### Biến môi trường bắt buộc trong `.env`

| Nhóm | Biến |
|---|---|
| Bắt buộc | `DATABASE_URL` (chuỗi `sqlserver://...`), `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `CRON_SECRET` |
| Khuyến nghị | `NEXT_PUBLIC_APP_URL`, `REDIS_URL`, `GEMINI_API_KEY` |
| Upload ảnh | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Thanh toán / hoàn tiền | `ESCROW_*`, `SEPAY_*` |
| Đăng nhập Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Vận chuyển | `GHN_API_TOKEN`, `GHN_SHOP_ID` |

`NEXTAUTH_URL` và `NEXT_PUBLIC_APP_URL` nên là địa chỉ thật mà người dùng mở (ví dụ `http://IP-VPS:3000` hoặc `https://tutefund.vn`). Nếu để `localhost` thì code tự bỏ giá trị đó và dùng host của request, nhưng link chia sẻ sẽ sai.

Ngoài code, phải cấu hình thêm trên dịch vụ ngoài:

1. **SQL Server**: whitelist IP VPS (hoặc mở cổng 1433 cho IP đó).
2. **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID**: thêm `<địa-chỉ-nền-tảng>/api/auth/callback/google` vào **Authorized redirect URIs**.
3. **SePay**: webhook trỏ về `<địa-chỉ-nền-tảng>/api/payment/sepay/webhook`.
4. **VNPay**: khai báo return URL `<địa-chỉ-nền-tảng>/api/payment/vnpay/return` nếu dùng VNPay.

## 2. Cập nhật về sau: chỉ cần push lên GitHub

```bash
# Trên máy dev
git push origin main
```

Trong tối đa ~2 phút, VPS sẽ:
1. `git fetch` thấy commit mới.
2. `git reset --hard origin/main` (bản local trên VPS luôn khớp GitHub).
3. `docker compose build --pull` rồi `docker compose up -d`.

Theo dõi:

```bash
tail -f /opt/tute-fund/deploy/vps/auto-deploy.log
systemctl list-timers tute-fund-autodeploy.timer
```

Cập nhật ngay không chờ timer:

```bash
sudo bash /opt/tute-fund/deploy/vps/update.sh
```

Tạm dừng / bật lại tự cập nhật:

```bash
sudo systemctl disable --now tute-fund-autodeploy.timer
sudo systemctl enable --now tute-fund-autodeploy.timer
```

### Thay đổi `prisma/schema.prisma`

Khi commit có sửa schema, sau khi deploy xong chạy thêm:

```bash
cd /opt/tute-fund && docker compose exec web npx prisma db push
```

## 3. Cài cron cho các job định kỳ

Trước đây các job này do Vercel Cron gọi theo giờ. Trên VPS phải tự đặt lịch, nếu không thì
chiến dịch không tự đóng, thanh toán treo không được dọn, đối soát SePay không chạy.

```bash
sudo bash /opt/tute-fund/deploy/vps/install-cron.sh
```

Script cài (giờ hệ thống của VPS, chạy lại nhiều lần không bị trùng):

| Giờ | Endpoint | Việc |
|---|---|---|
| 01:00 | `/api/cron/update-campaign-status` | Đóng chiến dịch hết hạn |
| 02:00 | `/api/cron/ship-sla` | Nhắc đơn quá hạn giao |
| 02:30 | `/api/cron/cleanup-payments` | Dọn giao dịch treo |
| 03:00 | `/api/cron/memberships` | Hết hạn gói thành viên |
| 04:00 | `/api/cron/sepay-reconcile` | Đối soát chuyển khoản SePay |

Script đọc `CRON_SECRET` trong `.env` và gửi header `Authorization: Bearer <CRON_SECRET>`
(route chấp nhận cả `?secret=`). Nếu `CRON_SECRET` để trống, endpoint vẫn chạy nhưng **không được bảo vệ** —
ai biết URL cũng gọi được.

Kiểm tra / gỡ:

```bash
curl -i -H "Authorization: Bearer <CRON_SECRET>" http://127.0.0.1:3000/api/cron/update-campaign-status
tail -f /var/log/tute-cron.log
crontab -l | grep -v '# tute-cron' | crontab -     # gỡ toàn bộ
```

Endpoint `/api/cron/check-links` có trong code nhưng không nằm trong lịch mặc định — thêm tay nếu cần.

## 4. Cách khác: deploy không cần git trên VPS

Dùng khi VPS không cho `git` hoặc bạn muốn kiểm soát file nào lên server.

```bash
# Trên máy dev
git clone https://github.com/Escanor292/X-Y-D-NG-CROWDFUNDING-PLATFORM.git tute-fund-clean
scp -r tute-fund-clean user@vps:/opt/tute-fund/
```

Trên VPS:

```bash
cd /opt/tute-fund
cp .env.example .env    # lần đầu, rồi điền thông tin
bash deploy.sh
```

Lần sau copy đè code mới (giữ `.env`) rồi chạy lại `bash deploy.sh`.

## 5. Tuỳ chọn: deploy ngay khi push bằng GitHub Actions

Copy file mẫu và khai báo secrets:

```bash
cp deploy/vps/github-actions-deploy.yml.example .github/workflows/deploy-vps.yml
```

Vào **GitHub → Settings → Secrets and variables → Actions**, thêm:

| Secret | Ý nghĩa |
|---|---|
| `VPS_HOST` | IP hoặc domain VPS |
| `VPS_USER` | user SSH (nên tạo user riêng có quyền docker) |
| `VPS_SSH_KEY` | private key (ed25519) cho user đó |
| `VPS_APP_DIR` | đường dẫn repo trên VPS, ví dụ `/opt/tute-fund` |

Nếu dùng cách này thì **tắt timer** để tránh hai cơ chế cùng build:

```bash
sudo systemctl disable --now tute-fund-autodeploy.timer
```

## 6. Kiểm tra sau khi deploy

```bash
docker compose -f /opt/tute-fund/docker-compose.yml ps
curl -I http://127.0.0.1:3000
docker logs --tail=100 tute-fund-web
```

## 7. Xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| `thieu file .env` | `cp .env.example .env` rồi điền, sau đó chạy lại `update.sh` |
| Container `unhealthy` | `docker logs tute-fund-web`; thường do `DATABASE_URL` sai hoặc SQL Server chặn IP VPS |
| Đăng nhập lỗi `UntrustedHost` | Đặt `NEXTAUTH_URL`/`AUTH_TRUST_HOST=true` đúng địa chỉ và rebuild |
| Đăng nhập Google báo `redirect_uri_mismatch` | Thêm đúng `<địa-chỉ>/api/auth/callback/google` vào Authorized redirect URIs của OAuth Client |
| Build hết dung lượng đĩa | `docker image prune -af && docker builder prune -f` |
| Timer chạy nhưng không cập nhật | `journalctl -u tute-fund-autodeploy -n 100`; kiểm tra VPS pull được repo |
| Cron không chạy | `crontab -l`, `tail -f /var/log/tute-cron.log`, kiểm tra container còn chạy |
| Muốn quay lại bản trước | `cd /opt/tute-fund && git reset --hard <commit> && bash deploy/vps/update.sh` |

## 8. Ghi chú

- `.env` **không bao giờ** commit và không bị ghi đè khi cập nhật.
- `next.config.ts` phải giữ `output: "standalone"` để Dockerfile đóng gói được.
- Port mặc định 3000; đặt Nginx/Caddy phía trước để có HTTPS.
- Repo hiện là **public**. Nếu chuyển sang private, VPS cần SSH deploy key: `ssh-keygen -t ed25519 -C vps-deploy`
  rồi thêm public key vào GitHub → Settings → Deploy keys, và đặt `REPO_URL=git@github.com:Escanor292/X-Y-D-NG-CROWDFUNDING-PLATFORM.git`
  khi chạy `bootstrap.sh`.
- Repo làm việc hằng ngày (kèm test, tài liệu) là repo khác; repo này chỉ để build và deploy.

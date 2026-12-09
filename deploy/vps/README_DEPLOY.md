# Deploy TuTe Fund lên VPS

Tài liệu này mô tả cách đưa nền tảng lên VPS và cách để **chỉ cần push code lên GitHub là VPS tự cập nhật**.

## 0. Cấu trúc

```
deploy/vps/
├── bootstrap.sh            # Cài lần đầu trên VPS mới (Docker + clone + .env + timer)
├── install-autoupdate.sh   # Cài/gỡ timer tự cập nhật từ GitHub
├── update.sh               # Pull commit mới nhất + build lại container
├── deploy.sh               # Build lại từ code đang có (dùng cho bản sạch upload tay)
└── github-actions-deploy.yml.example  # (Tuỳ chọn) deploy ngay khi push, thay cho timer
```

`scripts/prepare-vps-bundle.mjs` sinh ra thư mục `deploy-vps/` — bản sạch chỉ gồm phần chạy được (không test, không tài liệu đồ án, không `node_modules`, không ảnh chụp).

## 1. Cài lần đầu trên VPS (khuyên dùng: git clone + tự cập nhật)

Yêu cầu: VPS Ubuntu/Debian 22.04+, đã trỏ được tới SQL Server và Redis của bạn.

```bash
# Trên VPS
curl -fsSL https://raw.githubusercontent.com/Escanor292/X-Y-D-NG-CROWDFUNDING-PLATFORM/main/deploy/vps/bootstrap.sh -o bootstrap.sh
sudo bash bootstrap.sh
```

Script sẽ:
1. Cài Docker nếu chưa có.
2. Clone repo bản sạch `Escanor292/X-Y-D-NG-CROWDFUNDING-PLATFORM` về `/opt/tute-fund` (đổi bằng biến `APP_DIR=/duong/dan`).
3. Tạo `/opt/tute-fund/.env` từ `.env.example` (nếu chưa có).
4. Build và chạy bản đầu tiên.
5. Cài `systemd timer` kiểm tra GitHub mỗi 120 giây.

Sau bước 3, **điền `.env` thật** rồi chạy lại `sudo bash /opt/tute-fund/deploy/vps/update.sh`.

### Biến môi trường bắt buộc trong `.env`

| Nhóm | Biến |
|---|---|
| Bắt buộc | `DATABASE_URL` (chuỗi `sqlserver://...`), `NEXTAUTH_URL`, `NEXTAUTH_SECRET` |
| Khuyến nghị | `REDIS_URL`, `NEXT_PUBLIC_APP_URL`, `GEMINI_API_KEY` |
| Upload ảnh | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Thanh toán / hoàn tiền | `ESCROW_*`, `SEPAY_*` |
| Vận chuyển | `GHN_API_TOKEN`, `GHN_SHOP_ID` |

`NEXTAUTH_URL` và `NEXT_PUBLIC_APP_URL` phải là domain thật (ví dụ `https://tutefund.vn`), không dùng `localhost`.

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

## 3. Cách khác: upload bản sạch `deploy-vps/`

Dùng khi VPS không cho `git` hoặc bạn muốn kiểm soát file nào lên server.

```bash
# Trên máy dev
npm run bundle:vps          # sinh lại deploy-vps/ bằng code mới nhất
# hoac lay thang tu GitHub:
# git clone https://github.com/Escanor292/X-Y-D-NG-CROWDFUNDING-PLATFORM.git

# Copy lên VPS
scp -r deploy-vps/* user@vps:/opt/tute-fund/
```

Trên VPS:

```bash
cd /opt/tute-fund
cp .env.example .env    # lần đầu, rồi điền thông tin
bash deploy.sh
```

Lần sau chỉ cần copy đè và chạy lại `bash deploy.sh`.

## 4. Tuỳ chọn: deploy ngay khi push bằng GitHub Actions

Cách này cho kết quả tức thì thay vì chờ timer. Copy file mẫu và khai báo secrets:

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

## 5. Kiểm tra sau khi deploy

```bash
docker compose -f /opt/tute-fund/docker-compose.yml ps
curl -I http://127.0.0.1:3000
docker logs --tail=100 tute-fund-web
```

## 6. Xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| `thieu file .env` | `cp .env.example .env` rồi điền, sau đó chạy lại `update.sh` |
| Container `unhealthy` | `docker logs tute-fund-web`; thường do `DATABASE_URL` sai hoặc SQL Server chặn IP VPS |
| Đăng nhập lỗi `UntrustedHost` | Đặt `NEXTAUTH_URL`/`AUTH_TRUST_HOST=true` đúng domain và rebuild |
| Build hết dung lượng đĩa | `docker image prune -af && docker builder prune -f` |
| Timer chạy nhưng không cập nhật | `journalctl -u tute-fund-autodeploy -n 100`; kiểm tra VPS pull được repo (private repo cần deploy key) |
| Muốn quay lại bản trước | `cd /opt/tute-fund && git reset --hard <commit> && bash deploy/vps/update.sh` |

## 7. Ghi chú

- `.env` **không bao giờ** commit và không bị ghi đè khi cập nhật.
- `next.config.ts` phải giữ `output: "standalone"` để Dockerfile đóng gói được.
- Port mặc định 3000; đặt Nginx/Caddy phía trước để có HTTPS.
**Hai repo, hai vai trò:**

| Repo | Nội dung |
|---|---|
| `Escanor292/msSQL` (repo làm việc) | Toàn bộ code + test + tài liệu đồ án |
| `Escanor292/X-Y-D-NG-CROWDFUNDING-PLATFORM` (bản sạch) | Chỉ phần chạy được (`src/`, `prisma/`, `public/`, cấu hình, `deploy/vps/`) — nguồn VPS dùng |

Đẩy bản sạch lên GitHub:

```bash
npm run bundle:vps
cd deploy-vps && bash deploy.sh   # kiem tra build tai cho (tuy chon)
# roi commit/push noi dung deploy-vps/ len X-Y-D-NG-CROWDFUNDING-PLATFORM
```

- Repo private trên VPS cần SSH deploy key: `ssh-keygen -t ed25519 -C vps-deploy` rồi thêm public key vào GitHub → Settings → Deploy keys.

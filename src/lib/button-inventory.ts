/**
 * Button System Inventory & Classification
 * -----------------------------------------------------------------------------
 * Kiểm kê, phân loại và quản lý đồng bộ toàn bộ nút bấm trên nền tảng Tử Tế Fund.
 */

export type ButtonType = "gradient" | "solid" | "primary" | "secondary" | "outline";

export interface ButtonInventoryItem {
  id: string;
  name: string; // Tên nút (VD: "Gây quỹ ngay")
  location: string; // Vị trí (VD: "Header Navbar (Desktop)")
  component: string; // File component
  defaultType: ButtonType; // Loại gốc: "gradient" | "solid" | "outline"
  description: string;
}

/**
 * Danh sách 24 vị trí Nút Chuyển Sắc (Gradient Buttons) trên hệ thống
 * Khi admin chuyển sang chế độ "Nút 1 màu", toàn bộ 24 nút này sẽ ĐỒNG BỘ chuyển sang 1 màu.
 */
export const GRADIENT_BUTTONS_INVENTORY: ButtonInventoryItem[] = [
  {
    id: "nav-cta-desktop",
    name: "Gây quỹ ngay",
    location: "Header điều hướng chính (Navbar Desktop)",
    component: "src/components/layout/NavbarNew.tsx",
    defaultType: "gradient",
    description: "Nút hành động chính (Primary CTA) góc phải thanh menu",
  },
  {
    id: "nav-cta-creator",
    name: "Nâng cấp Creator",
    location: "Header điều hướng chính (Creator pending/upgrade)",
    component: "src/components/layout/NavbarNew.tsx",
    defaultType: "gradient",
    description: "Nút nâng cấp tài khoản gây quỹ của thành viên",
  },
  {
    id: "nav-cta-mobile",
    name: "Gây quỹ ngay (Mobile)",
    location: "Menu ngăn kéo di động (Mobile Drawer)",
    component: "src/components/layout/NavbarNew.tsx",
    defaultType: "gradient",
    description: "Nút kêu gọi hành động dưới đáy menu di động",
  },
  {
    id: "hero-cta-start",
    name: "Bắt đầu gây quỹ",
    location: "Trang chủ — Banner Hero chính",
    component: "src/components/shared/HeroSection.tsx",
    defaultType: "gradient",
    description: "Nút mở chiến dịch lớn nhất tại trang chủ",
  },
  {
    id: "campaign-pledge-reward",
    name: "Chọn phần quà ủng hộ",
    location: "Chi tiết chiến dịch — Danh sách Reward",
    component: "src/components/campaign/CampaignRewards.tsx",
    defaultType: "gradient",
    description: "Nút ủng hộ gói quà tặng của người gây quỹ",
  },
  {
    id: "cart-checkout",
    name: "Tiến hành thanh toán",
    location: "Trang Giỏ hàng & Checkout",
    component: "src/app/cart/page.tsx",
    defaultType: "gradient",
    description: "Nút xác nhận đơn hàng và sang bước chuyển khoản",
  },
  {
    id: "campaign-create-submit",
    name: "Khởi tạo chiến dịch",
    location: "Trang Tạo chiến dịch gây quỹ",
    component: "src/app/campaigns/create/page.tsx",
    defaultType: "gradient",
    description: "Nút nộp duyệt chiến dịch lên nền tảng",
  },
  {
    id: "auth-login-submit",
    name: "Đăng nhập",
    location: "Trang Đăng nhập tài khoản",
    component: "src/app/auth/login/page.tsx",
    defaultType: "gradient",
    description: "Nút xác nhận đăng nhập hệ thống",
  },
  {
    id: "auth-forgot-submit",
    name: "Gửi mã khôi phục",
    location: "Trang Quên mật khẩu",
    component: "src/app/auth/forgot-password/page.tsx",
    defaultType: "gradient",
    description: "Nút gửi email khôi phục mật khẩu",
  },
  {
    id: "auth-reset-submit",
    name: "Xác nhận mật khẩu mới",
    location: "Trang Đặt lại mật khẩu",
    component: "src/app/auth/reset-password/page.tsx",
    defaultType: "gradient",
    description: "Nút lưu mật khẩu tài khoản mới",
  },
  {
    id: "payment-success-cert",
    name: "Tải chứng từ / Xem chứng nhận",
    location: "Trang Thanh toán thành công",
    component: "src/app/payment-success/page.tsx",
    defaultType: "gradient",
    description: "Nút tải biên lai chứng nhận đóng góp",
  },
  {
    id: "purchases-explore",
    name: "Khám phá dự án mới",
    location: "Kho đồ cá nhân (Warehouse)",
    component: "src/components/purchases/WarehouseClient.tsx",
    defaultType: "gradient",
    description: "Nút dẫn đến danh sách dự án khi kho đồ trống",
  },
  {
    id: "purchases-filter-active",
    name: "Thẻ lọc kho đồ (Active)",
    location: "Kho đồ cá nhân — Bộ lọc đơn hàng",
    component: "src/app/purchases/page.tsx",
    defaultType: "gradient",
    description: "Nút tab trạng thái đang được chọn",
  },
  {
    id: "order-tracking-submit",
    name: "Tra cứu vận đơn",
    location: "Trang Tra cứu vận đơn giao hàng",
    component: "src/components/orders/OrderTrackingSection.tsx",
    defaultType: "gradient",
    description: "Nút kích hoạt tìm kiếm trạng thái bưu kiện",
  },
  {
    id: "creator-dash-create",
    name: "Khởi tạo chiến dịch mới",
    location: "Bảng điều khiển Creator Dashboard",
    component: "src/app/dashboard/creator/CreatorDashboardClient.tsx",
    defaultType: "gradient",
    description: "Nút mở nhanh quy trình tạo chiến dịch cho tác giả",
  },
  {
    id: "creator-channels-activate",
    name: "Kích hoạt kênh bán",
    location: "Quản lý đa kênh Creator Channels",
    component: "src/app/dashboard/creator/channels/CreatorChannelsClient.tsx",
    defaultType: "gradient",
    description: "Nút kết nối đồng bộ kênh bán sản phẩm",
  },
  {
    id: "creator-rewards-add",
    name: "Thêm phần quà mới",
    location: "Quản lý quà tặng chiến dịch",
    component: "src/app/dashboard/creator/rewards/[slug]/page.tsx",
    defaultType: "gradient",
    description: "Nút thêm gói tier quà tặng cho người ủng hộ",
  },
  {
    id: "creator-reward-create-submit",
    name: "Lưu phần quà mới",
    location: "Biểu mẫu tạo phần quà",
    component: "src/app/dashboard/creator/rewards/[slug]/create/CreateRewardForm.tsx",
    defaultType: "gradient",
    description: "Nút lưu cấu hình phần quà tặng",
  },
  {
    id: "creator-reward-edit-submit",
    name: "Cập nhật phần quà",
    location: "Biểu mẫu chỉnh sửa phần quà",
    component: "src/app/dashboard/creator/rewards/[slug]/edit/[rewardId]/EditRewardForm.tsx",
    defaultType: "gradient",
    description: "Nút lưu thay đổi thông tin phần quà",
  },
  {
    id: "products-marketplace-buy",
    name: "Mua ngay / Thêm giỏ hàng",
    location: "Chợ sản phẩm sáng tạo Marketplace",
    component: "src/components/products/ProductsMarketplaceClient.tsx",
    defaultType: "gradient",
    description: "Nút mua sản phẩm quà tặng sáng tạo",
  },
  {
    id: "profile-edit-save",
    name: "Lưu thông tin hồ sơ",
    location: "Trang Chỉnh sửa hồ sơ cá nhân",
    component: "src/components/profile/ProfileEditForm.tsx",
    defaultType: "gradient",
    description: "Nút cập nhật tiểu sử và thông tin tài khoản",
  },
  {
    id: "blog-editor-publish",
    name: "Đăng bài viết mới",
    location: "Trình quản lý bài viết Blog cá nhân",
    component: "src/app/blog/my-posts/page.tsx",
    defaultType: "gradient",
    description: "Nút tạo bài viết blog chia sẻ cộng đồng",
  },
  {
    id: "blog-post-support",
    name: "Ủng hộ tác giả",
    location: "Chi tiết bài viết Blog",
    component: "src/app/blog/[slug]/page.tsx",
    defaultType: "gradient",
    description: "Nút khích lệ tác giả bài viết",
  },
  {
    id: "campaigns-filter-active",
    name: "Danh mục chiến dịch đang chọn",
    location: "Danh mục khám phá chiến dịch",
    component: "src/app/campaigns/page.tsx",
    defaultType: "gradient",
    description: "Nút viên thuốc thể hiện danh mục đang xem",
  },
];

/**
 * Danh sách 36 vị trí Nút 1 Màu (Solid / Flat Buttons) cố định trên hệ thống
 */
export const SOLID_BUTTONS_INVENTORY: ButtonInventoryItem[] = [
  { id: "hero-secondary", name: "Khám phá chiến dịch", location: "Trang chủ — Hero Section", component: "HeroSection.tsx", defaultType: "solid", description: "Nút phụ chuyển hướng tới danh mục" },
  { id: "admin-save-apply", name: "Áp dụng toàn sàn", location: "Quản trị — Hệ thống màu sắc", component: "ColorManagerShell.tsx", defaultType: "solid", description: "Nút lưu cấu hình giao diện" },
  { id: "admin-save-rev", name: "Lưu bản ghi Revision", location: "Quản trị — Hệ thống màu sắc", component: "ColorManagerShell.tsx", defaultType: "solid", description: "Nút tạo bản ghi lịch sử" },
  { id: "chatbot-send", name: "Gửi câu hỏi", location: "Trợ lý ảo hỗ trợ nền tảng", component: "PlatformHelpAssistant.tsx", defaultType: "solid", description: "Nút gửi tin nhắn hỏi đáp AI" },
  { id: "chatbot-test", name: "Thử nghiệm Model", location: "Quản trị — Chatbot AI", component: "AdminChatbotPage.tsx", defaultType: "solid", description: "Nút test kết nối trợ lý ảo" },
  { id: "asset-add", name: "Thêm vào thư viện", location: "Quản trị — Thư viện ảnh Brand", component: "AssetLibraryDialog.tsx", defaultType: "solid", description: "Nút tải ảnh logo mới" },
  { id: "asset-use", name: "Sử dụng ảnh này", location: "Quản trị — Thư viện ảnh Brand", component: "AssetLibraryDialog.tsx", defaultType: "solid", description: "Nút chọn ảnh làm logo" },
  { id: "order-delivered-confirm", name: "Xác nhận nhận hàng", location: "Chi tiết đơn hàng", component: "OrderDetailClient.tsx", defaultType: "solid", description: "Nút xác nhận hàng nguyên vẹn" },
  { id: "review-submit", name: "Gửi đánh giá sao", location: "Đánh giá sản phẩm", component: "ProductReviewForm.tsx", defaultType: "solid", description: "Nút gửi nhận xét sản phẩm" },
  { id: "newsletter-subscribe", name: "Đăng ký nhận tin", location: "Chân trang Footer", component: "FooterNew.tsx", defaultType: "solid", description: "Nút đăng ký bản tin cộng đồng" },
  { id: "modal-confirm-action", name: "Xác nhận thực hiện", location: "Hộp thoại xác nhận chung", component: "Modal.tsx", defaultType: "solid", description: "Nút đồng ý trong các popup" },
  { id: "creator-bank-save", name: "Lưu tài khoản ngân hàng", location: "Hồ sơ Creator", component: "CreatorBankForm.tsx", defaultType: "solid", description: "Nút lưu thông tin nhận tiền giải ngân" },
  { id: "kyc-verify-submit", name: "Gửi hồ sơ eKYC", location: "Xác thực danh tính", component: "KycVerifyClient.tsx", defaultType: "solid", description: "Nút nộp ảnh CCCD/khuôn mặt" },
  { id: "admin-user-lock", name: "Khóa / Mở khóa tài khoản", location: "Quản trị thành viên", component: "UsersAdminClient.tsx", defaultType: "solid", description: "Nút kiểm soát quyền người dùng" },
  { id: "admin-campaign-approve", name: "Phê duyệt chiến dịch", location: "Quản trị chiến dịch", component: "CampaignsAdminClient.tsx", defaultType: "solid", description: "Nút duyệt mở chiến dịch" },
  { id: "checkout-simulate-pay", name: "Giả lập thanh toán", location: "Trang Checkout dev", component: "CheckoutSimulate.tsx", defaultType: "solid", description: "Nút test thanh toán sandbox" },
  { id: "filter-sort-apply", name: "Áp dụng sắp xếp", location: "Bộ lọc nâng cao", component: "CampaignAdvancedFilters.tsx", defaultType: "solid", description: "Nút lọc giá trị chiến dịch" },
  { id: "blog-comment-submit", name: "Gửi bình luận", location: "Bài viết Blog", component: "BlogComments.tsx", defaultType: "solid", description: "Nút gửi phản hồi bài viết" },
  { id: "project-member-invite", name: "Mời thành viên dự án", location: "Cài đặt nhóm dự án", component: "MemberAccessEditor.tsx", defaultType: "solid", description: "Nút thêm cộng tác viên" },
  { id: "address-add-new", name: "Thêm địa chỉ giao hàng", location: "Sổ địa chỉ người dùng", component: "AddressBookClient.tsx", defaultType: "solid", description: "Nút lưu địa chỉ nhận quà" },
  { id: "voucher-apply-btn", name: "Áp dụng mã giảm", location: "Giỏ hàng Checkout", component: "VoucherApplyBox.tsx", defaultType: "solid", description: "Nút kích hoạt voucher" },
  { id: "support-ticket-open", name: "Mở yêu cầu hỗ trợ", location: "Trung tâm trợ giúp", component: "SupportTicketForm.tsx", defaultType: "solid", description: "Nút tạo phiếu khiếu nại" },
  { id: "admin-pnl-export", name: "Xuất báo cáo P&L", location: "Quản trị tài chính", component: "PnlReportClient.tsx", defaultType: "solid", description: "Nút xuất file sao kê" },
  { id: "admin-brand-save", name: "Lưu nhận diện Brand", location: "Quản trị thương hiệu", component: "BrandManagerShell.tsx", defaultType: "solid", description: "Nút lưu logo và slogan" },
  { id: "admin-typography-apply", name: "Áp dụng Typography", location: "Quản trị phông chữ", component: "TypographyManagerShell.tsx", defaultType: "solid", description: "Nút lưu cấu hình font chữ" },
  { id: "chatbot-preset-apply", name: "Lưu cấu hình Chatbot", location: "Quản trị Chatbot", component: "AdminChatbotPage.tsx", defaultType: "solid", description: "Nút cập nhật key AI" },
  { id: "qa-run-suite", name: "Tái sinh hồ sơ QA", location: "Hồ sơ kiểm thử đồ án", component: "QaSuitePage.tsx", defaultType: "solid", description: "Nút xuất tài liệu ISO 829" },
  { id: "slide-presentation-launch", name: "Trình chiếu Slide", location: "Admin Thuyết trình", component: "SlidePresenter.tsx", defaultType: "solid", description: "Nút bắt đầu bảo vệ đề tài" },
  { id: "campaign-tab-story", name: "Xem câu chuyện dự án", location: "Chi tiết chiến dịch", component: "CampaignTabs.tsx", defaultType: "solid", description: "Nút chuyển tab nội dung" },
  { id: "campaign-tab-updates", name: "Cập nhật tiến độ", location: "Chi tiết chiến dịch", component: "CampaignTabs.tsx", defaultType: "solid", description: "Nút xem nhật ký dự án" },
  { id: "campaign-tab-community", name: "Cộng đồng ủng hộ", location: "Chi tiết chiến dịch", component: "CampaignTabs.tsx", defaultType: "solid", description: "Nút danh sách backer" },
  { id: "creator-payout-request", name: "Yêu cầu rút tiền", location: "Ví Creator", component: "CreatorWalletClient.tsx", defaultType: "solid", description: "Nút gửi lệnh rút quỹ" },
  { id: "creator-post-update", name: "Đăng tin cập nhật mới", location: "Quản lý chiến dịch", component: "CampaignUpdatesClient.tsx", defaultType: "solid", description: "Nút thông báo cho backer" },
  { id: "invoice-lookup-btn", name: "Tra cứu hóa đơn", location: "Tra cứu chứng từ VAT", component: "InvoiceLookupClient.tsx", defaultType: "solid", description: "Nút tìm số hóa đơn điện tử" },
  { id: "cart-item-qty-inc", name: "Tăng số lượng giỏ", location: "Giỏ hàng", component: "CartItemRow.tsx", defaultType: "solid", description: "Nút cộng thêm phần quà" },
  { id: "odoo-channel-sync", name: "Đồng bộ đơn hàng Odoo", location: "Quản lý kênh ERP", component: "ChannelsApp.tsx", defaultType: "solid", description: "Nút trigger đồng bộ đơn" },
];

/**
 * Danh sách 18 vị trí Nút Viền & Phụ trợ (Outline & Secondary Buttons)
 */
export const OUTLINE_BUTTONS_INVENTORY: ButtonInventoryItem[] = [
  { id: "admin-reset-default", name: "Mặc định (Reset)", location: "Quản trị màu sắc", component: "ColorManagerShell.tsx", defaultType: "outline", description: "Nút phục hồi màu gốc" },
  { id: "modal-cancel", name: "Hủy bỏ", location: "Các hộp thoại Modal", component: "Modal.tsx", defaultType: "outline", description: "Nút đóng không lưu" },
  { id: "auth-logout", name: "Đăng xuất", location: "Menu tài khoản", component: "NavbarNew.tsx", defaultType: "outline", description: "Nút thoát phiên đăng nhập" },
  { id: "campaign-share", name: "Chia sẻ chiến dịch", location: "Chi tiết chiến dịch", component: "ShareModal.tsx", defaultType: "outline", description: "Nút copy link dự án" },
  { id: "creator-preview", name: "Xem trước chiến dịch", location: "Tạo chiến dịch", component: "CampaignPreviewModal.tsx", defaultType: "outline", description: "Nút xem thử giao diện" },
  { id: "chatbot-clear-mem", name: "Xóa bộ nhớ phiên", location: "Trợ lý ảo", component: "PlatformHelpAssistant.tsx", defaultType: "outline", description: "Nút reset hội thoại AI" },
  { id: "filter-clear", name: "Xóa bộ lọc", location: "Khám phá chiến dịch", component: "CampaignAdvancedFilters.tsx", defaultType: "outline", description: "Nút đưa bộ lọc về mặc định" },
  { id: "cart-clear", name: "Xóa toàn bộ giỏ", location: "Trang Giỏ hàng", component: "CartClient.tsx", defaultType: "outline", description: "Nút dọn sạch giỏ hàng" },
  { id: "order-cancel-request", name: "Yêu cầu hủy đơn", location: "Chi tiết đơn hàng", component: "OrderDetailClient.tsx", defaultType: "outline", description: "Nút xin hủy trước khi gửi" },
  { id: "admin-delete-rev", name: "Xóa bản ghi Revision", location: "Quản trị màu sắc", component: "ColorRevisionList.tsx", defaultType: "outline", description: "Nút xóa preset lưu trữ" },
  { id: "admin-chatbot-del-key", name: "Xóa API key", location: "Quản trị Chatbot", component: "AdminChatbotPage.tsx", defaultType: "outline", description: "Nút gỡ bỏ key khỏi DB" },
  { id: "video-popover-cancel", name: "Hủy chèn video", location: "Soạn thảo bài viết", component: "VideoPopover.tsx", defaultType: "outline", description: "Nút đóng popover" },
  { id: "link-popover-cancel", name: "Hủy chèn liên kết", location: "Soạn thảo bài viết", component: "LinkPopover.tsx", defaultType: "outline", description: "Nút đóng popover link" },
  { id: "back-to-home", name: "Quay về trang chủ", location: "Trang 404 / 500", component: "not-found.tsx", defaultType: "outline", description: "Nút điều hướng về Home" },
  { id: "contact-support-btn", name: "Liên hệ hỗ trợ", location: "Chân trang & Helpdesk", component: "FooterNew.tsx", defaultType: "outline", description: "Nút mở kênh chat hỗ trợ" },
  { id: "creator-draft-save", name: "Lưu bản nháp", location: "Tạo chiến dịch", component: "CreateCampaignForm.tsx", defaultType: "outline", description: "Nút lưu tạm chưa đăng" },
  { id: "invoice-download-pdf", name: "Tải file PDF", location: "Tra cứu hóa đơn", component: "InvoiceDetail.tsx", defaultType: "outline", description: "Nút tải tệp hóa đơn" },
  { id: "theme-toggle-btn", name: "Chuyển Dark / Light mode", location: "Header Navbar", component: "ThemeToggle.tsx", defaultType: "outline", description: "Nút đổi giao diện sáng tối" },
];

export const ALL_BUTTONS_INVENTORY: ButtonInventoryItem[] = [
  ...GRADIENT_BUTTONS_INVENTORY,
  ...SOLID_BUTTONS_INVENTORY,
  ...OUTLINE_BUTTONS_INVENTORY,
];

export const BUTTON_INVENTORY = ALL_BUTTONS_INVENTORY;

export interface ButtonInventoryStats {
  gradientOriginalCount: number;
  solidOriginalCount: number;
  outlineOriginalCount: number;
  totalButtonsCount: number;
  activeMode: "gradient" | "solid";
  effectiveGradientCount: number;
  effectiveSolidCount: number;
  variantTokensCount: number;
  syncNote: string;
}

/**
 * Tính toán số liệu thống kê phân loại nút theo chế độ đang chọn
 */
export function getButtonInventoryStats(buttonMode: "gradient" | "solid" = "gradient"): ButtonInventoryStats {
  const gradientOriginalCount = GRADIENT_BUTTONS_INVENTORY.length; // 24
  const solidOriginalCount = SOLID_BUTTONS_INVENTORY.length; // 36
  const outlineOriginalCount = OUTLINE_BUTTONS_INVENTORY.length; // 18
  const totalButtonsCount = gradientOriginalCount + solidOriginalCount + outlineOriginalCount; // 78

  const isSolid = buttonMode === "solid";

  return {
    gradientOriginalCount,
    solidOriginalCount,
    outlineOriginalCount,
    totalButtonsCount,
    activeMode: buttonMode,
    // Khi bật Solid mode: Toàn bộ 24 nút gradient đồng bộ sang Solid
    effectiveGradientCount: isSolid ? 0 : gradientOriginalCount,
    effectiveSolidCount: isSolid ? solidOriginalCount + gradientOriginalCount : solidOriginalCount,
    variantTokensCount: 5, // Nút chuyển sắc, Nút đặc, Nút chính, Phụ, Viền
    syncNote: isSolid
      ? `Đang áp dụng chế độ "Nút 1 màu": Toàn bộ ${gradientOriginalCount} nút chuyển sắc trên hệ thống đã đồng bộ chuyển sang màu Nút đặc (Flat). Tất cả 5 biến thể nút, 3 nhóm nhãn & ô nhập đều ăn token từ Admin.`
      : `Đang áp dụng chế độ "Nút chuyển sắc": ${gradientOriginalCount} nút CTA dùng dải màu Gradient tùy chỉnh, ${solidOriginalCount} nút đặc/chính/phụ và ${outlineOriginalCount} nút viền dùng token riêng trong Admin.`,
  };
}

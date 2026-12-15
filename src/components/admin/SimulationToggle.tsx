'use client';

import { useEffect, useState } from 'react';
import { FlaskConical, Loader2, CreditCard, Truck, RotateCcw, CheckCircle2, Trash2, CalendarClock, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useSession } from 'next-auth/react';
import { useI18n } from '@/i18n';
import { formatVND } from '@/lib/utils';
import PledgeCelebration from '@/components/campaign/PledgeCelebration';

export default function SimulationToggle() {
  const { locale, brandName } = useI18n();
  const { data: session } = useSession();
  const vi = locale === 'vi';
  const t = (viText: string, enText: string) => (vi ? viText : enText);
  const [on, setOn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showAnonymousSample, setShowAnonymousSample] = useState(false);

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((response) => response.json())
      .then((data) => setOn(Boolean(data.simulationMode)))
      .catch(() => toast.error(t('Không tải được chế độ giả lập', 'Could not load simulation mode')))
      .finally(() => setLoading(false));
  }, []);

  const toggle = async () => {
    setBusy(true);
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ simulationMode: !on }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t('Không lưu được', 'Could not save'));
      setOn(Boolean(data.simulationMode));
      toast.success(
        data.simulationMode
          ? t('Đã bật giả lập toàn sàn (Thanh toán & vận chuyển)', 'Marketplace-wide simulation enabled (Payments & shipping)')
          : t('Đã tắt chế độ giả lập', 'Simulation mode turned off'),
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Không lưu được', 'Could not save'));
    } finally {
      setBusy(false);
    }
  };

  const refreshSamples = async () => {
    if (
      !window.confirm(
        t(
          'Làm mới hạn dữ liệu mẫu? Chỉ các chiến dịch thử nghiệm sắp hết hạn hoặc đang bị khóa vì quá hạn mới được gia hạn. Chiến dịch thật giữ nguyên.',
          'Refresh the sample-data deadline? Only test campaigns that are about to expire, or locked because they are overdue, can be extended. Live campaigns stay unchanged.',
        ),
      )
    )
      return;
    setBusy(true);
    try {
      const response = await fetch('/api/admin/sample-clocks', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t('Không làm mới được', 'Could not refresh'));
      toast.success(data.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Không làm mới được', 'Could not refresh'));
    } finally {
      setBusy(false);
    }
  };

  const wipe = async () => {
    if (
      !window.confirm(
        t(
          'Xóa tất cả đơn giả lập? Các khoản đã huy động, người ủng hộ, mục trong Kho và hội viên do giả lập tạo ra sẽ bị xóa.',
          'Delete all simulated orders? Raised totals, supporters, Library items, and members created by simulation will be removed.',
        ),
      )
    )
      return;
    setBusy(true);
    try {
      const response = await fetch('/api/admin/simulation', { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t('Không xóa được', 'Could not delete'));
      toast.success(data.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Không xóa được', 'Could not delete'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {showCelebration ? (
        <PledgeCelebration
          amountLabel={formatVND(350000)}
          campaignTitle={t(`Chiến dịch mẫu — ${brandName}`, `Sample campaign — ${brandName}`)}
          backerName={session?.user?.name}
          isAnonymous={showAnonymousSample}
          onClose={() => { setShowCelebration(false); setShowAnonymousSample(false); }}
        />
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          disabled={loading || busy}
          className={`inline-flex h-11 items-center gap-2 rounded-2xl px-5 text-sm font-black text-white shadow-sm transition active:scale-95 disabled:opacity-60 ${
            on ? 'bg-amber-500 hover:bg-amber-600' : 'bg-slate-700 hover:bg-slate-800'
          }`}
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <FlaskConical size={16} />}
          {loading
            ? t('Đang kiểm tra...', 'Checking...')
            : on
              ? t('Đang bật giả lập (toàn sàn)', 'Simulation is ON (entire marketplace)')
              : t('Bật chế độ giả lập', 'Turn on simulation mode')}
        </button>

        <button
          type="button"
          onClick={() => { setShowAnonymousSample(false); setShowCelebration(true); }}
          className="inline-flex h-11 items-center gap-1.5 rounded-2xl border border-pink-200 bg-white px-4 text-sm font-bold text-pink-700 hover:bg-pink-50 shadow-sm transition active:scale-95"
        >
          <Sparkles size={14} />
          {t('Xem hoạt ảnh sau thanh toán', 'Preview the post-payment animation')}
        </button>

        <button
          type="button"
          onClick={() => { setShowAnonymousSample(true); setShowCelebration(true); }}
          className="inline-flex h-11 items-center gap-1.5 rounded-2xl border border-pink-200 bg-white px-4 text-sm font-bold text-pink-700 hover:bg-pink-50 shadow-sm transition active:scale-95"
        >
          <Sparkles size={14} />
          {t('Xem bản ủng hộ ẩn danh', 'Preview the anonymous pledge')}
        </button>

        <button
          type="button"
          onClick={refreshSamples}
          disabled={busy}
          className="inline-flex h-11 items-center gap-1.5 rounded-2xl border border-emerald-200 bg-white px-4 text-sm font-bold text-emerald-800 hover:bg-emerald-50 shadow-sm transition active:scale-95 disabled:opacity-60"
        >
          <CalendarClock size={14} />
          {t('Làm mới hạn dữ liệu mẫu', 'Refresh sample-data deadlines')}
        </button>

        <button
          type="button"
          onClick={wipe}
          disabled={busy}
          className="inline-flex h-11 items-center gap-1.5 rounded-2xl border border-amber-200 bg-white px-4 text-sm font-bold text-amber-800 hover:bg-amber-50 shadow-sm transition active:scale-95 disabled:opacity-60"
        >
          <Trash2 size={14} />
          {t('Xóa dữ liệu giả lập', 'Delete simulated data')}
        </button>
      </div>

      {on ? (
        <div className="rounded-2xl bg-amber-50/80 border border-amber-200/80 p-4 space-y-2.5 animate-in fade-in">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-900 uppercase tracking-wider">
            <CheckCircle2 size={14} className="text-amber-600" />
            {t('Các tính năng giả lập đang bật cho tài khoản Admin:', 'Simulation features currently on for the Admin account:')}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-amber-950">
            <div className="flex items-start gap-2 bg-white/70 p-2.5 rounded-xl border border-amber-100">
              <CreditCard size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold">{t('1. Giả lập thanh toán (Checkout)', '1. Simulate payment (Checkout)')}</strong>
                <span className="text-slate-600">
                  {t(
                    'Admin ủng hộ, mua quà, thanh toán giỏ hàng hoặc COD sẽ thành công ngay mà không cần chuyển khoản thật.',
                    'Admin pledges, reward purchases, cart checkout, or COD succeed immediately with no real bank transfer.',
                  )}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 bg-white/70 p-2.5 rounded-xl border border-amber-100">
              <Truck size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold">{t('2. Giả lập giao hàng (Vận chuyển / bưu cục)', '2. Simulate shipping (Shipping / post office)')}</strong>
                <span className="text-slate-600">
                  {t(
                    'Trên mọi đơn, Admin chọn đơn vị vận chuyển (GHTK, Viettel Post, GHN...) rồi bấm 4 mốc: xuất kho, giao thành công, giao thất bại, hoàn hàng. Bản đồ vẽ tuyến đường thật bằng Goong Directions; mốc trung chuyển trên tuyến là vị trí ước tính.',
                    'On any order, Admin picks a carrier (GHTK, Viettel Post, GHN...) then taps one of four milestones: dispatched, delivered, failed, returned. The map draws the real road route with Goong Directions; transit markers on it are estimated positions.',
                  )}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 bg-white/70 p-2.5 rounded-xl border border-amber-100 sm:col-span-2">
              <RotateCcw size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold">{t('3. Giả lập hoàn tiền', '3. Simulate a refund')}</strong>
                <span className="text-slate-600">
                  {t(
                    'Trên đơn đã thanh toán, Admin bấm Giả lập hoàn tiền tức thì. Khoản hoàn vào sổ ngay; người mua nhận lại tiền sau 1–2 ngày. Có thể đính kèm ảnh hoặc video hàng hóa.',
                    'On a paid order, Admin taps Simulate instant refund. The refund posts to the ledger right away; the buyer sees the money back in 1–2 days. You can attach photos or video of the goods.',
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-500 italic">
          {t(
            '* Khi tắt, hệ thống chạy thật: đơn hàng cần chuyển khoản đã đối soát SePay, và kiện hàng theo cập nhật thực tế từ đơn vị vận chuyển.',
            '* When this is off, the system runs for real: orders need a SePay-reconciled transfer, and parcels follow live updates from the carrier.',
          )}
        </p>
      )}
    </div>
  );
}

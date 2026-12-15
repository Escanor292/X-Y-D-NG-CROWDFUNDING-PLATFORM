import Link from "next/link";
import { Home, Compass, ShoppingBag, ArrowRight, HelpCircle, FileText } from "lucide-react";
import { getBrandConfig } from "@/lib/brand-config";

export async function generateMetadata() {
  const { brandName } = await getBrandConfig();
  return {
    title: "404 - Không tìm thấy trang",
    description: `Trang bạn mở không tồn tại hoặc đã được chuyển đi trên nền tảng gây quỹ cộng đồng ${brandName}.`,
  };
}

export default async function NotFound() {
  const { brandName } = await getBrandConfig();
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-2xl w-full text-center space-y-8 animate-fade-in-up">
        {/* Badge & Status code */}
        <div className="space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-pgreen/10 text-pgreen border border-pgreen/20">
            Lỗi 404
          </span>
          <h1 className="font-display text-7xl sm:text-8xl font-black text-dblue dark:text-slate-100 tracking-tight">
            404
          </h1>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
            Không tìm thấy trang
          </h2>
          <p className="max-w-lg mx-auto text-base text-gray-600 dark:text-slate-300 leading-relaxed">
            Đường dẫn bạn mở có thể đã hết hạn, đã đổi, hoặc không tồn tại trên {brandName}.
          </p>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-pgreen text-white font-bold text-sm shadow-lg shadow-pgreen/20 hover:bg-pgreen/90 hover:-translate-y-0.5 transition-all duration-200"
          >
            <Home size={18} />
            Về trang chủ
          </Link>
          <Link
            href="/campaigns"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white dark:bg-slate-800 text-dblue dark:text-slate-100 font-bold text-sm border border-gray-200 dark:border-white/10 hover:border-pgreen hover:text-pgreen dark:hover:text-pgreen shadow-xs hover:-translate-y-0.5 transition-all duration-200"
          >
            <Compass size={18} />
            Xem chiến dịch
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 font-bold text-sm border border-gray-200 dark:border-white/10 hover:border-pgreen hover:text-pgreen dark:hover:text-pgreen shadow-xs hover:-translate-y-0.5 transition-all duration-200"
          >
            <ShoppingBag size={18} />
            Chợ sản phẩm
          </Link>
        </div>

        {/* Quick Navigation Cards */}
        <div className="pt-8 border-t border-gray-100 dark:border-white/10">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500 mb-4">
            Hoặc thử các trang này
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <Link
              href="/huong-dan/creator"
              className="p-4 rounded-2xl bg-gray-50/80 dark:bg-slate-800/60 border border-gray-100 dark:border-white/5 hover:border-pgreen/30 hover:bg-pgreen/5 transition group"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-sm text-gray-900 dark:text-white group-hover:text-pgreen transition">
                  Hướng dẫn
                </span>
                <HelpCircle size={16} className="text-gray-400 group-hover:text-pgreen transition" />
              </div>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Cách gây quỹ và cách ủng hộ
              </p>
            </Link>

            <Link
              href="/gioi-thieu"
              className="p-4 rounded-2xl bg-gray-50/80 dark:bg-slate-800/60 border border-gray-100 dark:border-white/5 hover:border-pgreen/30 hover:bg-pgreen/5 transition group"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-sm text-gray-900 dark:text-white group-hover:text-pgreen transition">
                  Về {brandName}
                </span>
                <ArrowRight size={16} className="text-gray-400 group-hover:text-pgreen transition" />
              </div>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Sứ mệnh và cam kết minh bạch
              </p>
            </Link>

            <Link
              href="/policy/terms"
              className="p-4 rounded-2xl bg-gray-50/80 dark:bg-slate-800/60 border border-gray-100 dark:border-white/5 hover:border-pgreen/30 hover:bg-pgreen/5 transition group"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-sm text-gray-900 dark:text-white group-hover:text-pgreen transition">
                  Điều khoản
                </span>
                <FileText size={16} className="text-gray-400 group-hover:text-pgreen transition" />
              </div>
              <p className="text-xs text-gray-500 dark:text-slate-400">
                Chính sách và điều khoản sử dụng
              </p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

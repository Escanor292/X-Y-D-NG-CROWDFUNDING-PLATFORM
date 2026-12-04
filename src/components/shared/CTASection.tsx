import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import T from '@/i18n/T';

export default function CTASection() {
  return (
    <section className="page-gutter-x py-16 sm:py-20">
      <div className="group relative mx-auto max-w-5xl overflow-hidden rounded-3xl gradient-green px-6 py-12 text-center text-white sm:px-10 sm:py-14 lg:p-16">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 group-hover:scale-110 transition duration-500" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2 group-hover:scale-125 transition duration-500" />

        <h2 className="relative z-10 mb-4 font-display text-3xl font-bold sm:mb-5 sm:text-4xl lg:text-5xl">
          <T k="cta.ready" />
        </h2>
        <p className="relative z-10 mx-auto mb-8 max-w-2xl text-base text-white/90 sm:mb-10 sm:text-lg">
          <T k="cta.readySub" />
        </p>
        <Link
          href="/campaigns/create"
          className="dark-keep tap-target relative z-10 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-8 py-4 text-base font-bold text-pgreen transition-all hover:shadow-2xl hover:shadow-white/40 group/btn sm:w-auto sm:px-10"
        >
          <span><T k="cta.createNow" /></span>
          <ArrowRight className="w-5 h-5 group-hover/btn:translate-x-1 transition" />
        </Link>
      </div>
    </section>
  );
}

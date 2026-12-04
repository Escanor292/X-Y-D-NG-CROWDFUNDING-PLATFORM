import { Edit3, Share2, Gift } from 'lucide-react';
import T from '@/i18n/T';

export default function ThreeStepsSection() {
  const steps = [
    { icon: Edit3, number: 1, title: 'steps.t1' as const, description: 'steps.d1' as const, gradient: 'gradient-green', delay: '0s' },
    { icon: Share2, number: 2, title: 'steps.t2' as const, description: 'steps.d2' as const, gradient: 'gradient-blue', delay: '0.2s' },
    { icon: Gift, number: 3, title: 'steps.t3' as const, description: 'steps.d3' as const, gradient: 'bg-gradient-to-br from-ebrown to-amber-600', delay: '0.4s' },
  ];

  return (
    <section className="page-gutter-x gradient-warm py-16 sm:py-20">
      <div className="mx-auto max-w-page">
        <div className="mb-10 text-center sm:mb-16">
          <h2 className="mb-3 font-display text-3xl font-bold text-dblue sm:text-4xl">
            <T k="steps.title" />
          </h2>
          <p className="text-gray-600 text-lg">
            <T k="steps.sub" />
          </p>
        </div>

        <div className="mx-auto grid max-w-5xl gap-10 sm:grid-cols-3 sm:gap-8">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div
                key={index}
                className="text-center group"
                style={{
                  animation: 'fadeInUp 0.6s ease-out forwards',
                  animationDelay: step.delay,
                  opacity: 0
                }}
              >
                <div className="mb-6 flex justify-center">
                  <div className="relative">
                    <div className={`flex h-20 w-20 items-center justify-center rounded-3xl shadow-xl transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl sm:h-24 sm:w-24 ${step.gradient}`}>
                      <Icon className="h-10 w-10 text-white sm:h-11 sm:w-11" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white font-display text-sm font-bold text-pgreen shadow-lg sm:h-8 sm:w-8">
                      {step.number}
                    </div>
                  </div>
                </div>
                <h3 className="mb-2 font-display text-lg font-bold text-dblue sm:text-xl">
                  <T k={step.title} />
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  <T k={step.description} />
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

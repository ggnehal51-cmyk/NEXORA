import { Cpu, Gamepad2, Headphones, Home, Smartphone, Watch, Zap } from 'lucide-react';
import { Model3DType } from '../../types/store';

interface ProductVisualFallbackProps {
  modelType: Model3DType;
  name: string;
  accentHex?: string;
}

export function ProductVisualFallback({ modelType, name, accentHex = '#7C3AED' }: ProductVisualFallbackProps) {
  const Icon =
    modelType === 'smartphone'
      ? Smartphone
      : modelType === 'smartwatch'
        ? Watch
        : modelType === 'headphones' || modelType === 'earbuds'
          ? Headphones
          : modelType === 'controller' || modelType === 'keyboard'
            ? Gamepad2
            : modelType === 'smarthome'
              ? Home
              : modelType === 'powerbank'
                ? Zap
                : Cpu;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200 dark:from-[#101423] dark:via-[#151A2E] dark:to-[#0C101B] p-6">
      <div
        className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full opacity-25 blur-2xl"
        style={{ backgroundColor: accentHex }}
      />
      <div className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-[#00C8FF]/20 blur-2xl" />
      <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-300/70 dark:border-white/15 bg-white/80 dark:bg-white/5 shadow-lg">
        <Icon className="h-9 w-9 text-[#7C3AED] dark:text-[#00C8FF]" strokeWidth={1.6} />
      </div>
      <span className="relative z-10 mt-4 text-center text-xs font-medium tracking-wide text-slate-600 dark:text-slate-300">
        {name}
      </span>
    </div>
  );
}

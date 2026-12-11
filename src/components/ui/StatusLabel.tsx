import { CheckCircle2, Clock, Wrench } from 'lucide-react';
import { ProductStatus } from '../../types/ecosystem';

interface StatusLabelProps {
  status: ProductStatus;
  surface?: 'dark' | 'light';
}

export function StatusLabel({ status, surface = 'dark' }: StatusLabelProps) {
  if (status === 'Available') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
          surface === 'dark' ? 'text-[#35D6A0]' : 'text-emerald-700'
        }`}
      >
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Available</span>
      </span>
    );
  }

  if (status === 'In Development') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
          surface === 'dark' ? 'text-[#55D8F2]' : 'text-[#5b21b6]'
        }`}
      >
        <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>In Development</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
        surface === 'dark' ? 'text-[#AD78FF]' : 'text-slate-600'
      }`}
    >
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Coming Soon</span>
    </span>
  );
}

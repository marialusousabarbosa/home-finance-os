import { ChevronLeft, ChevronRight } from "lucide-react";
import { MONTH_NAMES } from "@/lib/api";

export default function MonthPicker({ year, month, onChange }) {
  const prev = () => {
    const m = month - 1;
    if (m < 1) onChange(year - 1, 12);
    else onChange(year, m);
  };
  const next = () => {
    const m = month + 1;
    if (m > 12) onChange(year + 1, 1);
    else onChange(year, m);
  };
  return (
    <div className="flex items-center justify-between bg-white rounded-full border border-stone-200 px-2 py-1.5 shadow-sm" data-testid="month-picker">
      <button onClick={prev} className="p-2 hover:bg-stone-100 rounded-full transition" data-testid="month-prev">
        <ChevronLeft size={18} />
      </button>
      <div className="font-heading font-medium text-sm" data-testid="month-label">
        {MONTH_NAMES[month - 1]} {year}
      </div>
      <button onClick={next} className="p-2 hover:bg-stone-100 rounded-full transition" data-testid="month-next">
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

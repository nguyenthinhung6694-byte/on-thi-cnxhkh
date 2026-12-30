import React from 'react';
import { Sun, Moon, Eye } from 'lucide-react';

const MODES = [
  { id: 'light', label: 'Sáng', title: 'Light Mode (Giấy ấm nhẹ mắt)', icon: Sun },
  { id: 'dark', label: 'Tối', title: 'Dark Mode (Nền tối học đêm)', icon: Moon },
  { id: 'grayscale', label: 'Xám', title: 'Grayscale (Đơn sắc dịu mắt đọc lâu)', icon: Eye },
];

export default function ThemeSwitcher({ theme, onChangeTheme, compact = false }) {
  return (
    <div
      className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-subtle p-1"
      role="radiogroup"
      aria-label="Chế độ hiển thị"
    >
      {MODES.map(({ id, label, title, icon: Icon }) => {
        const active = theme === id;
        return (
          <button
            key={id}
            type="button"
            title={title}
            role="radio"
            aria-checked={active}
            onClick={() => onChangeTheme(id)}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-all ${
              active
                ? 'bg-surface text-ink shadow-sm ring-1 ring-line'
                : 'text-muted hover:text-ink'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            {!compact && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}

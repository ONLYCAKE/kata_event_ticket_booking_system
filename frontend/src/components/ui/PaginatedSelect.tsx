import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface PaginatedSelectOption {
  value: string;
  label: string;
}

export interface PaginatedSelectProps {
  id?: string;
  label: string;
  options: PaginatedSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  pageSize?: number;
}

export function PaginatedSelect({
  id,
  label,
  options,
  value,
  onChange,
  placeholder = 'Select an option',
  disabled = false,
  pageSize = 10,
}: PaginatedSelectProps) {
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const containerRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(pageSize);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, searchQuery]);

  const visibleOptions = useMemo(
    () => filteredOptions.slice(0, visibleCount),
    [filteredOptions, visibleCount]
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        setSearchQuery('');
        setVisibleCount(pageSize);
      }
      return next;
    });
  };

  const handleScroll = (event: React.UIEvent<HTMLUListElement>) => {
    const el = event.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 16) {
      setVisibleCount((prev) =>
        prev < filteredOptions.length ? Math.min(prev + pageSize, filteredOptions.length) : prev
      );
    }
  };

  return (
    <div ref={containerRef} className="relative w-full space-y-1.5">
      <label htmlFor={triggerId} className="block text-sm font-medium text-text-primary">
        {label}
      </label>

      <button
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={handleToggle}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3.5 text-left text-sm transition-colors focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:bg-bg disabled:opacity-60',
          selectedOption ? 'text-text-primary' : 'text-text-secondary/70'
        )}
      >
        <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-text-secondary transition-transform duration-150',
            isOpen && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-lg border border-border bg-surface shadow-lg">
          <div className="border-b border-border p-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-secondary"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(pageSize);
                }}
                placeholder={`Search ${label.toLowerCase()}...`}
                aria-label={`Search ${label.toLowerCase()}`}
                className="h-8 w-full rounded-md border border-border bg-bg pl-8 pr-2.5 text-xs text-text-primary placeholder:text-text-secondary/60 focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <ul
            role="listbox"
            aria-label={label}
            onScroll={handleScroll}
            className="max-h-52 overflow-y-auto py-1 text-sm"
          >
            {visibleOptions.length === 0 ? (
              <li className="px-3.5 py-2 text-xs text-text-secondary">No matches found</li>
            ) : (
              visibleOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <li
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={cn(
                      'cursor-pointer px-3.5 py-2 transition-colors',
                      isSelected
                        ? 'bg-primary-light font-semibold text-primary-dark'
                        : 'text-text-primary hover:bg-bg'
                    )}
                  >
                    {opt.label}
                  </li>
                );
              })
            )}
          </ul>

          {filteredOptions.length > 0 && (
            <div className="border-t border-border bg-bg/70 px-3 py-1.5 text-[11px] text-text-secondary">
              Showing {visibleOptions.length} of {filteredOptions.length}
              {visibleOptions.length < filteredOptions.length && ' · Scroll for more'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}


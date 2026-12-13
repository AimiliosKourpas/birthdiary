'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowDownZA,
  ArrowUpAZ,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Filter,
  SortAsc,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import type { FilterType } from '@/lib/friends/helpers';

export type { FilterType };

export type SortType =
  | 'upcoming'
  | 'upcomingLast'
  | 'nameAsc'
  | 'nameDesc'
  | 'ageAsc'
  | 'ageDesc';

interface SortAndFilterProps {
  filter: FilterType;
  setFilter: (value: FilterType) => void;
  sort: SortType;
  setSort: (value: SortType) => void;
}

const ICONS = {
  filter: Filter,
  calendarDays: CalendarDays,
  calendarCheck: CalendarCheck,
  calendarClock: CalendarClock,
  arrowUpAZ: ArrowUpAZ,
  arrowDownZA: ArrowDownZA,
  userMinus: UserMinus,
  userPlus: UserPlus,
  sortAsc: SortAsc,
} as const;

const OPTIONS = {
  filter: [
    { label: 'All Friends', value: 'all', iconKey: 'filter' as keyof typeof ICONS },
    { label: 'This Month', value: 'thisMonth', iconKey: 'calendarDays' },
    { label: 'Today', value: 'today', iconKey: 'calendarCheck' },
    { label: 'Upcoming Birthdays', value: 'upcoming', iconKey: 'calendarClock' },
  ] as { label: string; value: FilterType; iconKey: keyof typeof ICONS }[],
  sort: [
    { label: 'Birthday Soon', value: 'upcoming', iconKey: 'calendarDays' },
    { label: 'Birthday Later', value: 'upcomingLast', iconKey: 'calendarCheck' },
    { label: 'Name A-Z', value: 'nameAsc', iconKey: 'arrowUpAZ' },
    { label: 'Name Z-A', value: 'nameDesc', iconKey: 'arrowDownZA' },
    { label: 'Oldest', value: 'ageAsc', iconKey: 'userPlus' },
    { label: 'Youngest', value: 'ageDesc', iconKey: 'userMinus' },
  ] as { label: string; value: SortType; iconKey: keyof typeof ICONS }[],
};

/**
 * A button that opens a list of choices, following the standard
 * "select-only listbox" keyboard pattern:
 *  - Enter, Space or the arrow keys on the button open the list;
 *  - Up/Down (and Home/End) move between choices;
 *  - Enter or Space picks the focused choice;
 *  - Escape closes and returns focus to the button.
 */
function Dropdown<T extends string>({
  label,
  icon,
  options,
  value,
  onChange,
  active = false,
}: {
  label: string;
  icon: React.ReactElement;
  options: { label: string; value: T; iconKey: keyof typeof ICONS }[];
  value: T;
  onChange: (value: T) => void;
  /** Highlights the button, e.g. while a filter is hiding some friends. */
  active?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLLIElement | null)[]>([]);
  const listId = useId();

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  const current = options[selectedIndex];

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  // Keyboard focus follows the highlighted choice while the list is open.
  useEffect(() => {
    if (open) optionRefs.current[activeIndex]?.focus();
  }, [open, activeIndex]);

  function openList() {
    setActiveIndex(selectedIndex);
    setOpen(true);
  }

  function close(returnFocus: boolean) {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }

  function select(next: T) {
    onChange(next);
    close(true);
  }

  function onOptionKeyDown(e: React.KeyboardEvent, optionValue: T) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % options.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + options.length) % options.length);
        break;
      case 'Home':
        e.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        select(optionValue);
        break;
      case 'Escape':
        e.preventDefault();
        close(true);
        break;
      case 'Tab':
        setOpen(false);
        break;
    }
  }

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        ref={buttonRef}
        onClick={() => (open ? close(false) : openList())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            openList();
          }
        }}
        className={`bd-icon-btn sm:w-auto sm:gap-2 sm:px-4 ${
          active ? 'border-brand-ink bg-sunk' : ''
        }`}
        title={label}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${current.label}`}
      >
        {icon}
        <span className="hidden text-sm font-semibold text-fg sm:inline">{current.label}</span>
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="bd-card absolute left-0 z-50 sm:left-auto sm:right-0 mt-2 min-w-[210px] p-2 shadow-xl"
        >
          {options.map(({ label: optionLabel, value: optionValue, iconKey }, index) => {
            const IconComp = ICONS[iconKey];
            const selected = optionValue === value;

            return (
              <li
                key={optionValue}
                ref={(el) => {
                  optionRefs.current[index] = el;
                }}
                onClick={() => select(optionValue)}
                onKeyDown={(e) => onOptionKeyDown(e, optionValue)}
                onMouseEnter={() => setActiveIndex(index)}
                tabIndex={-1}
                role="option"
                aria-selected={selected}
                className={`flex cursor-pointer items-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-semibold outline-none transition-colors focus-visible:outline-none ${
                  selected
                    ? 'bg-brand text-on-brand'
                    : 'text-body hover:bg-soft focus:bg-soft focus:text-fg'
                }`}
              >
                <IconComp className="h-4 w-4" aria-hidden="true" />
                {optionLabel}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function SortAndFilter({
  filter,
  setFilter,
  sort,
  setSort,
}: SortAndFilterProps) {
  return (
    <div className="flex items-center gap-2">
      <Dropdown
        label="Filter friends"
        icon={<Filter className="h-5 w-5" aria-hidden="true" />}
        options={OPTIONS.filter}
        value={filter}
        onChange={setFilter}
        active={filter !== 'all'}
      />

      <Dropdown
        label="Sort friends"
        icon={<SortAsc className="h-5 w-5" aria-hidden="true" />}
        options={OPTIONS.sort}
        value={sort}
        onChange={setSort}
      />
    </div>
  );
}

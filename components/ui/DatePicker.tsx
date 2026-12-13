'use client';

import React, { forwardRef } from 'react';
import DatePicker from 'react-datepicker';
import { CalendarDays, ChevronDown } from 'lucide-react';
import 'react-datepicker/dist/react-datepicker.css';
import { cn } from '@/lib/utils';
import { formatDateOnly, fromLocalDate, parseDateOnly, toLocalDate } from '@/lib/birthdays';

type CustomDatePickerProps = {
  name: string;
  selectedDate: Date | null;
  onChange: (date: Date | null) => void;
  placeholder?: string;
  required?: boolean;
  /** id of the visible <label> element that names this field. */
  labelId?: string;
};

type DateInputProps = {
  value?: string;
  onClick?: () => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLElement>) => void;
  placeholder?: string;
  labelId?: string;
};

// Both directions go through lib/birthdays.ts, which never touches UTC, so
// the day picked is exactly the day shown and stored.
function toInputDate(date: Date | null) {
  return date ? formatDateOnly(fromLocalDate(date)) : '';
}

function fromInputDate(value: string) {
  const parsed = parseDateOnly(value);
  return parsed ? toLocalDate(parsed) : null;
}

const BirthdayDateInput = forwardRef<HTMLButtonElement, DateInputProps>(
  ({ value, onClick, onKeyDown, placeholder, labelId }, ref) => {
    const valueId = labelId ? `${labelId}-value` : undefined;

    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        onKeyDown={onKeyDown}
        aria-haspopup="dialog"
        aria-labelledby={labelId && valueId ? `${labelId} ${valueId}` : undefined}
        className="bd-input flex items-center justify-between gap-3 text-left"
      >
        <span className="flex min-w-0 items-center gap-3">
          <CalendarDays className="h-5 w-5 shrink-0 text-brand-ink" aria-hidden="true" />

          <span id={valueId} className={cn('truncate', value ? 'text-fg' : 'text-muted')}>
            {value || placeholder || 'Choose a birthdate...'}
          </span>
        </span>

        <ChevronDown className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
      </button>
    );
  }
);

BirthdayDateInput.displayName = 'BirthdayDateInput';

export default function CustomDatePicker({
  name,
  selectedDate,
  onChange,
  placeholder = 'Choose a birthdate...',
  required = false,
  labelId,
}: CustomDatePickerProps) {
  return (
    <>
      {/* Mobile: use what everyone uses — native date picker */}
      <input
        type="date"
        name={name}
        value={toInputDate(selectedDate)}
        onChange={(e) => onChange(fromInputDate(e.target.value))}
        // Not `required`: on desktop this input is hidden, and browsers
        // silently refuse to submit a form with a hidden required field.
        // The forms check for a missing date and show a message instead.
        aria-required={required}
        max={toInputDate(new Date())}
        aria-labelledby={labelId}
        className="bd-input sm:hidden"
      />

      {/* Desktop/tablet: pretty calendar */}
      <div className="hidden sm:block">
        <DatePicker
          selected={selectedDate}
          onChange={onChange}
          dateFormat="dd/MM/yyyy"
          placeholderText={placeholder}
          showMonthDropdown
          showYearDropdown
          dropdownMode="select"
          maxDate={new Date()}
          showPopperArrow={false}
          calendarClassName="birthdiary-calendar"
          popperClassName="birthdiary-datepicker-popper"
          wrapperClassName="w-full"
          shouldCloseOnSelect
          popperPlacement="bottom-start"
          customInput={<BirthdayDateInput placeholder={placeholder} labelId={labelId} />}
        />
      </div>
    </>
  );
}
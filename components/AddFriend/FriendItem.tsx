'use client';

import { useEffect, useRef, useState } from 'react';
import {
  formatCountdown,
  formatFullBirthday,
  formatNextBirthday,
  getDaysUntilNextBirthday,
  getCurrentAge,
  isBirthdayToday,
} from '../../lib/friends/helpers';
import {
  formatDateOnly,
  fromLocalDate,
  parseDateOnly,
  toLocalDate,
} from '../../lib/birthdays';
import {
  Pencil,
  Trash2,
  Save,
  X,
  Cake,
  CalendarDays,
  Gift,
} from 'lucide-react';
import CustomDatePicker from '@/components/ui/DatePicker';

interface Friend {
  id: string;
  name: string;
  birthday: string;
}

interface FriendItemProps {
  friend: Friend;
  isEditing: boolean;
  setEditingId: (id: string | null) => void;
  fetchFriends: () => void;
}

// The date picker works with local Date objects, so build one at local
// midnight from the stored 'YYYY-MM-DD' value.
function toPickerDate(birthday: string) {
  const parsed = parseDateOnly(birthday);
  return parsed ? toLocalDate(parsed) : null;
}

export default function FriendItem({
  friend,
  isEditing,
  setEditingId,
  fetchFriends,
}: FriendItemProps) {
  const [editName, setEditName] = useState(friend.name);
  const [editBirthday, setEditBirthday] = useState<Date | null>(
    toPickerDate(friend.birthday)
  );
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancelDeleteRef = useRef<HTMLButtonElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);

  const birthdayToday = isBirthdayToday(friend.birthday);
  const daysUntil = getDaysUntilNextBirthday(friend.birthday);
  const age = getCurrentAge(friend.birthday);

  const ids = {
    name: `friend-${friend.id}-name`,
    birthday: `friend-${friend.id}-birthday`,
    confirmTitle: `friend-${friend.id}-confirm-title`,
    confirmText: `friend-${friend.id}-confirm-text`,
  };

  // When the confirmation appears, move keyboard focus to the safe choice.
  useEffect(() => {
    if (confirmingDelete) cancelDeleteRef.current?.focus();
  }, [confirmingDelete]);

  // Cancelled edits are discarded, so reopening shows the saved values.
  function cancelEdit() {
    setError(null);
    setEditName(friend.name);
    setEditBirthday(toPickerDate(friend.birthday));
    setEditingId(null);
  }

  function cancelDelete() {
    setConfirmingDelete(false);
    setError(null);
    deleteButtonRef.current?.focus();
  }

  async function handleUpdate() {
    setError(null);

    if (!editBirthday) {
      setError('Please choose a birth date.');
      return;
    }

    setBusy(true);

    try {
      const res = await fetch('/api/friends/update', {
        method: 'POST',
        body: JSON.stringify({
          friendId: friend.id,
          name: editName,
          birthday: formatDateOnly(fromLocalDate(editBirthday)),
        }),
        headers: { 'Content-Type': 'application/json' },
      });

      if (res.ok) {
        setEditingId(null);
        fetchFriends();
      } else {
        const result = await res.json().catch(() => null);
        setError(result?.error || 'Failed to update');
      }
    } catch {
      setError('Failed to update. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    setError(null);

    try {
      const res = await fetch('/api/friends/delete', {
        method: 'POST',
        body: JSON.stringify({ friendId: friend.id }),
        headers: { 'Content-Type': 'application/json' },
      });

      if (res.ok) {
        fetchFriends();
      } else {
        const result = await res.json().catch(() => null);
        setError(result?.error || 'Failed to delete');
      }
    } catch {
      setError('Failed to delete. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (isEditing) {
    return (
      <li className="bd-card border-line-strong p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleUpdate();
          }}
        >
          <div className="mb-4 flex items-center gap-2 text-sm font-bold text-brand-ink">
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Editing birthday
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor={ids.name} className="bd-label">
                Friend’s name
              </label>
              <input
                id={ids.name}
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="bd-input"
              />
            </div>

            <div>
              <span id={ids.birthday} className="bd-label">
                Date of birth
              </span>
              <CustomDatePicker
                name="birthday"
                selectedDate={editBirthday}
                onChange={(date) => setEditBirthday(date)}
                labelId={ids.birthday}
                required
              />
            </div>

            <div role="alert" className="empty:hidden">
              {error && <p className="bd-notice bd-notice-error">{error}</p>}
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={cancelEdit}
                type="button"
                className="bd-btn bd-btn-secondary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Cancel
              </button>

              <button type="submit" disabled={busy} className="bd-btn bd-btn-primary">
                <Save className="h-4 w-4" aria-hidden="true" />
                {busy ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li
      className={`bd-card p-5 transition-shadow hover:shadow-md ${
        birthdayToday ? 'border-warm-line bg-warm-soft' : ''
      }`}
    >
      {birthdayToday && (
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-warm-line bg-surface px-3 py-1 text-xs font-bold uppercase tracking-wide text-warm-ink">
          <Cake className="h-4 w-4" aria-hidden="true" />
          Birthday today!
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-xl font-bold text-fg">{friend.name}</h3>

          <p className="mt-0.5 text-sm text-body">
            {birthdayToday
              ? `Today · ${formatNextBirthday(friend.birthday)} 💌`
              : `${formatCountdown(daysUntil)} · ${formatNextBirthday(friend.birthday)}`}
          </p>
        </div>

        <div className="flex shrink-0 gap-2">
          <button
            onClick={() => {
              setConfirmingDelete(false);
              setError(null);
              // Always start from what is saved now.
              setEditName(friend.name);
              setEditBirthday(toPickerDate(friend.birthday));
              setEditingId(friend.id);
            }}
            type="button"
            aria-label={`Edit ${friend.name}`}
            className="bd-icon-btn"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            ref={deleteButtonRef}
            onClick={() => setConfirmingDelete(true)}
            type="button"
            aria-label={`Delete ${friend.name}`}
            aria-expanded={confirmingDelete}
            className="bd-icon-btn text-muted hover:text-danger-ink"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 sm:gap-3">
        <div className="rounded-2xl border border-line bg-page/40 px-3 py-2.5">
          <dt className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted">
            <CalendarDays className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
            Birthday
          </dt>
          <dd className="text-sm font-bold text-fg sm:text-base">
            {formatFullBirthday(friend.birthday)}
          </dd>
        </div>

        <div className="rounded-2xl border border-line bg-page/40 px-3 py-2.5">
          <dt className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted">
            <Gift className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
            Age
          </dt>
          <dd className="text-sm font-bold text-fg sm:text-base">{age}</dd>
        </div>
      </dl>

      {confirmingDelete && (
        <div
          role="alertdialog"
          aria-labelledby={ids.confirmTitle}
          aria-describedby={ids.confirmText}
          onKeyDown={(e) => {
            if (e.key === 'Escape') cancelDelete();
          }}
          className="mt-4 rounded-2xl border border-danger-line bg-danger-soft p-4"
        >
          <p id={ids.confirmTitle} className="font-bold text-fg">
            Delete {friend.name}’s birthday?
          </p>
          <p id={ids.confirmText} className="mt-1 text-sm text-body">
            It will be removed from your diary. This can’t be undone.
          </p>

          <div role="alert" className="empty:hidden">
            {error && <p className="mt-3 text-sm font-semibold text-danger-ink">{error}</p>}
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              ref={cancelDeleteRef}
              onClick={cancelDelete}
              type="button"
              className="bd-btn bd-btn-secondary"
            >
              Cancel
            </button>

            <button
              onClick={handleDelete}
              disabled={busy}
              type="button"
              className="bd-btn bd-btn-danger"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {busy ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

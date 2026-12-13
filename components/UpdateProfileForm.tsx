'use client';

import { useState, useEffect } from 'react';
import { Save, UserRound, Cake } from 'lucide-react';
import CustomDatePicker from '@/components/ui/DatePicker';
import { formatDateOnly, fromLocalDate, parseDateOnly, toLocalDate } from '@/lib/birthdays';

interface UpdateProfileFormProps {
  initialName: string;
  initialBirthdate: string;
}

function toPickerDate(birthdate: string) {
  const parsed = parseDateOnly(birthdate);
  return parsed ? toLocalDate(parsed) : null;
}

export default function UpdateProfileForm({
  initialName,
  initialBirthdate,
}: UpdateProfileFormProps) {
  const [fullName, setFullName] = useState(initialName);
  const [birthdate, setBirthdate] = useState<Date | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setBirthdate(toPickerDate(initialBirthdate));
  }, [initialBirthdate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!birthdate) {
      setMessage({ text: 'Please choose a birth date.', type: 'error' });
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          birthdate: formatDateOnly(fromLocalDate(birthdate)),
        }),
      });

      setMessage(
        res.ok
          ? { text: 'Profile updated beautifully 🎉', type: 'success' }
          : { text: 'Oops! There was an error updating your profile.', type: 'error' }
      );
    } catch {
      setMessage({ text: 'Couldn’t reach BirthDiary. Please try again.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bd-card p-6">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-fg">Profile details</h2>
        <p className="text-sm text-body">Your personal birthday diary info.</p>
      </div>

      <div className="flex flex-col gap-5">
        <div>
          <label htmlFor="name" className="bd-label">
            <UserRound className="h-4 w-4 text-brand-ink" aria-hidden="true" />
            Full name
          </label>

          <input
            id="name"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="bd-input"
            placeholder="Your full name"
            required
            disabled={loading}
          />
        </div>

        <div>
          <span id="profile-birthdate-label" className="bd-label">
            <Cake className="h-4 w-4 text-brand-ink" aria-hidden="true" />
            Birthdate
          </span>

          <CustomDatePicker
            name="birthdate"
            selectedDate={birthdate}
            onChange={setBirthdate}
            placeholder="Choose your birthday"
            labelId="profile-birthdate-label"
            required
          />
        </div>

        <button type="submit" disabled={loading} className="bd-btn bd-btn-primary min-h-12 w-full">
          <Save className="h-4 w-4" aria-hidden="true" />
          {loading ? 'Saving...' : 'Save profile'}
        </button>

        <div role="status" aria-live="polite" className="empty:hidden">
          {message && (
            <p
              className={`bd-notice text-center ${
                message.type === 'success' ? 'bd-notice-success' : 'bd-notice-error'
              }`}
            >
              {message.text}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}

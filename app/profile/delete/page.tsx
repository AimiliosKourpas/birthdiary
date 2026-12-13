'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import FormWrapper from '@/components/ui/FormWrapper'

export default function DeleteAccountPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmationText, setConfirmationText] = useState('')
  const router = useRouter()

  const handleDelete = async () => {
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/profile/delete', {
        method: 'DELETE',
      })

      if (res.ok) {
        router.push('/')
        return
      }

      const data = await res.json().catch(() => null)
      setError(data?.error || 'Something went wrong.')
    } catch {
      setError('Couldn’t reach BirthDiary. Please try again.')
    }

    setLoading(false)
  }

  return (
    <FormWrapper>
      <div className="bd-card border-danger-line p-6 sm:p-8">
        <h1 className="mb-4 flex items-center gap-2 text-2xl font-extrabold tracking-tight text-fg">
          <span role="img" aria-label="warning">
            ⚠️
          </span>
          Delete Account
        </h1>

        <p className="mb-5 text-base leading-7 text-body">
          This action will <strong className="text-danger-ink">permanently delete</strong> your account and every birthday you saved in BirthDiary.
          Please be certain before you proceed.
        </p>

        <label htmlFor="delete-confirmation" className="bd-label font-medium text-body">
          <span>
            To confirm, please type <strong className="font-mono text-fg">DELETE</strong> in the box below:
          </span>
        </label>

        <input
          id="delete-confirmation"
          type="text"
          autoComplete="off"
          value={confirmationText}
          onChange={(e) => setConfirmationText(e.target.value.toUpperCase())}
          placeholder="Type DELETE to confirm"
          className="bd-input mb-5 font-mono"
        />

        <div role="alert" className="empty:hidden">
          {error && <p className="bd-notice bd-notice-error mb-4 text-center">{error}</p>}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <button
            onClick={handleDelete}
            disabled={loading || confirmationText !== 'DELETE'}
            type="button"
            className="bd-btn bd-btn-danger min-h-12 flex-1"
          >
            {loading ? 'Deleting...' : 'Delete My Account'}
          </button>

          <Link href="/profile" className="bd-btn bd-btn-secondary min-h-12 flex-1">
            Cancel
          </Link>
        </div>
      </div>
    </FormWrapper>
  )
}

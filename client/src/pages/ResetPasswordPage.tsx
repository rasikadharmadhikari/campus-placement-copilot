import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AuthField from '../components/AuthField'
import AuthLayout from '../components/AuthLayout'
import { AuthRequestError, submitPasswordRecovery } from '../lib/authApi'
import {
  getFieldErrors,
  resetPasswordSchema,
  type AuthFieldErrors,
} from '../lib/authSchemas'

function ResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updatePassword(event: ChangeEvent<HTMLInputElement>) {
    setPassword(event.currentTarget.value)
    setFieldErrors((current) => ({ ...current, password: undefined }))
    setFormError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setFieldErrors({})

    const result = resetPasswordSchema.safeParse({ token, password })
    if (!result.success) {
      setFieldErrors(getFieldErrors(result.error.issues))
      return
    }

    setIsSubmitting(true)
    try {
      await submitPasswordRecovery('/api/auth/reset-password', result.data)
      navigate('/login', {
        replace: true,
        state: { successMessage: 'Your password has been reset. Log in to continue.' },
      })
    } catch (error) {
      setFormError(
        error instanceof AuthRequestError
          ? error.message
          : 'Unable to reset your password. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      description="Choose a new password for your account."
      footer={
        <>
          Need another link?{' '}
          <Link
            className="font-semibold text-blue-700 underline-offset-4 hover:underline"
            to="/forgot-password"
          >
            Request a reset
          </Link>
        </>
      }
      title="Reset your password"
    >
      <form className="space-y-5" noValidate onSubmit={handleSubmit}>
        {formError && (
          <div
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-800"
            role="alert"
          >
            {formError}
          </div>
        )}

        <AuthField
          autoComplete="new-password"
          error={fieldErrors.password}
          id="reset-password"
          label="New password"
          minLength={8}
          name="password"
          onChange={updatePassword}
          type="password"
          value={password}
        />
        <button
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? 'Resetting…' : 'Reset password'}
        </button>
      </form>
    </AuthLayout>
  )
}

export default ResetPasswordPage

import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AuthField from '../components/AuthField'
import AuthLayout from '../components/AuthLayout'
import { AuthRequestError, submitPasswordRecovery } from '../lib/authApi'
import {
  forgotPasswordSchema,
  getFieldErrors,
  type AuthFieldErrors,
} from '../lib/authSchemas'

function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  function updateEmail(event: ChangeEvent<HTMLInputElement>) {
    setEmail(event.currentTarget.value)
    setFieldErrors({})
    setFormError(null)
    setIsSubmitted(false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setFieldErrors({})

    const result = forgotPasswordSchema.safeParse({ email })
    if (!result.success) {
      setFieldErrors(getFieldErrors(result.error.issues))
      return
    }

    setIsSubmitting(true)
    try {
      await submitPasswordRecovery('/api/auth/forgot-password', result.data)
      setIsSubmitted(true)
    } catch (error) {
      setFormError(
        error instanceof AuthRequestError
          ? error.message
          : 'Unable to request a password reset. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      description="Enter your account email and we’ll send instructions if an account matches."
      footer={
        <>
          Remembered your password?{' '}
          <Link
            className="font-semibold text-blue-700 underline-offset-4 hover:underline"
            to="/login"
          >
            Log in
          </Link>
        </>
      }
      title="Forgot your password?"
    >
      {isSubmitted ? (
        <p
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-5 text-emerald-800"
          role="status"
        >
          If an account with that email exists, password reset instructions have
          been sent.
        </p>
      ) : (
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
            autoComplete="email"
            error={fieldErrors.email}
            id="forgot-password-email"
            label="Email address"
            name="email"
            onChange={updateEmail}
            type="email"
            value={email}
          />
          <button
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}

export default ForgotPasswordPage

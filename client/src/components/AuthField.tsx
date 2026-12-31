import type { ChangeEventHandler } from 'react'
import type { AuthFieldName } from '../lib/authSchemas'

type AuthFieldProps = {
  autoComplete: string
  error?: string
  id: string
  label: string
  maxLength?: number
  minLength?: number
  name: AuthFieldName
  onChange: ChangeEventHandler<HTMLInputElement>
  type: 'email' | 'password' | 'text'
  value: string
}

function AuthField({
  autoComplete,
  error,
  id,
  label,
  maxLength,
  minLength,
  name,
  onChange,
  type,
  value,
}: AuthFieldProps) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-800" htmlFor={id}>
        {label}
      </label>
      <input
        autoComplete={autoComplete}
        className={`min-h-12 w-full rounded-lg border bg-white px-3.5 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
            : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100'
        }`}
        id={id}
        maxLength={maxLength}
        minLength={minLength}
        name={name}
        onChange={onChange}
        type={type}
        value={value}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={Boolean(error)}
        required
      />
      {error && (
        <p className="mt-1.5 text-sm text-red-700" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

export default AuthField

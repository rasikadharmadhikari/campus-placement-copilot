import { z } from 'zod'

export const registrationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(100, 'Name must be 100 characters or fewer.'),
  email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
})

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
  password: z.string().min(1, 'Enter your password.'),
})

export type AuthFieldName = 'name' | 'email' | 'password'
export type RegistrationInput = z.infer<typeof registrationSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type AuthFieldErrors = Partial<Record<AuthFieldName, string>>

export function getFieldErrors(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): AuthFieldErrors {
  const errors: AuthFieldErrors = {}

  for (const issue of issues) {
    const field = issue.path[0]
    if (
      (field === 'name' || field === 'email' || field === 'password') &&
      !errors[field]
    ) {
      errors[field] = issue.message
    }
  }

  return errors
}

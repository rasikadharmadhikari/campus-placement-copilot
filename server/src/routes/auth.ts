import bcrypt from 'bcrypt'
import { Router } from 'express'
import { z } from 'zod'
import { User } from '../models/User.js'

const router = Router()

const registrationSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8),
})

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  )
}

router.post('/register', async (request, response) => {
  const result = registrationSchema.safeParse(request.body)

  if (!result.success) {
    const fields = Object.fromEntries(
      result.error.issues.map((issue) => [issue.path.join('.'), issue.message]),
    )
    return response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid registration input',
        fields,
      },
    })
  }

  try {
    const { password, ...userInput } = result.data
    const passwordHash = await bcrypt.hash(password, 12)
    const user = await User.create({
      ...userInput,
      passwordHash,
      role: 'student',
    })

    return response.status(201).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return response.status(409).json({
        error: {
          code: 'DUPLICATE_EMAIL',
          message: 'An account with this email already exists',
        },
      })
    }

    const errorType = error instanceof Error ? error.name : 'UnknownError'
    console.error(`Registration failed (${errorType})`)
    return response.status(500).json({
      error: {
        code: 'REGISTRATION_FAILED',
        message: 'Unable to register account',
      },
    })
  }
})

export default router

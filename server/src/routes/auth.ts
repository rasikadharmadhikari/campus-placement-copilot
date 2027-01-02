import bcrypt from 'bcrypt'
import { createHash, randomBytes } from 'node:crypto'
import rateLimit from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import { Router } from 'express'
import { z } from 'zod'
import { env } from '../config/env.js'
import { User, type UserRole } from '../models/User.js'
import { PasswordResetToken } from '../models/PasswordResetToken.js'
import { requireAuth } from '../middleware/auth.js'
import { sendPasswordResetEmail } from '../services/mail.js'

const router = Router()
const cookieName = 'placement_token'
const tokenLifetime = '15m'
const cookieLifetimeMs = 15 * 60 * 1000
const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: env.NODE_ENV === 'production',
  path: '/',
}

const registrationSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8),
})

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
})

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
})

const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/i),
  password: registrationSchema.shape.password,
})

const recoveryMessage =
  'If an account with that email exists, password reset instructions have been sent.'

function createRecoveryRateLimit() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_request, response) =>
      response.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many password reset attempts. Please try again later.',
        },
      }),
  })
}

const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_request, response) =>
    response.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many login attempts. Please try again later.',
      },
    }),
})

const forgotPasswordRateLimit = createRecoveryRateLimit()
const resetPasswordRateLimit = createRecoveryRateLimit()

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  )
}

function safeUser(user: {
  id: string
  name: string
  email: string
  role: UserRole
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  }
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

router.post('/login', loginRateLimit, async (request, response) => {
  const result = loginSchema.safeParse(request.body)

  if (!result.success) {
    const fields = Object.fromEntries(
      result.error.issues.map((issue) => [issue.path.join('.'), issue.message]),
    )
    return response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid login input',
        fields,
      },
    })
  }

  try {
    const { email, password } = result.data
    const user = await User.findOne({ email }).select('+passwordHash')
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return response.status(401).json({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
        },
      })
    }

    const token = jwt.sign(
      { role: user.role },
      env.JWT_SECRET,
      {
        algorithm: 'HS256',
        subject: user.id,
        expiresIn: tokenLifetime,
      },
    )
    response.cookie(cookieName, token, {
      ...cookieOptions,
      maxAge: cookieLifetimeMs,
    })
    return response.status(200).json({ user: safeUser(user) })
  } catch (error) {
    const errorType = error instanceof Error ? error.name : 'UnknownError'
    console.error(`Login failed (${errorType})`)
    return response.status(503).json({
      error: {
        code: 'AUTH_UNAVAILABLE',
        message: 'Unable to authenticate at this time',
      },
    })
  }
})

router.post(
  '/forgot-password',
  forgotPasswordRateLimit,
  async (request, response) => {
    const result = forgotPasswordSchema.safeParse(request.body)

    if (!result.success) {
      const fields = Object.fromEntries(
        result.error.issues.map((issue) => [
          issue.path.join('.'),
          issue.message,
        ]),
      )
      return response.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid password reset input',
          fields,
        },
      })
    }

    try {
      const user = await User.findOne({ email: result.data.email })
      if (user) {
        const token = randomBytes(32).toString('hex')
        const tokenHash = createHash('sha256').update(token).digest('hex')
        await PasswordResetToken.create({
          userId: user._id,
          tokenHash,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        })
        const resetUrl = new URL('/reset-password', env.CLIENT_URL)
        resetUrl.searchParams.set('token', token)
        await sendPasswordResetEmail(user.email, resetUrl.toString())
      }

      return response.status(200).json({ message: recoveryMessage })
    } catch (error) {
      const errorType = error instanceof Error ? error.name : 'UnknownError'
      console.error(`Password reset request failed (${errorType})`)
      return response.status(503).json({
        error: {
          code: 'PASSWORD_RESET_UNAVAILABLE',
          message: recoveryMessage,
        },
      })
    }
  },
)

router.post(
  '/reset-password',
  resetPasswordRateLimit,
  async (request, response) => {
    const result = resetPasswordSchema.safeParse(request.body)

    if (!result.success) {
      const fields = Object.fromEntries(
        result.error.issues.map((issue) => [
          issue.path.join('.'),
          issue.message,
        ]),
      )
      return response.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid password reset input',
          fields,
        },
      })
    }

    try {
      const passwordHash = await bcrypt.hash(result.data.password, 12)
      const tokenHash = createHash('sha256')
        .update(result.data.token)
        .digest('hex')
      const resetToken = await PasswordResetToken.findOneAndDelete({
        tokenHash,
        expiresAt: { $gt: new Date() },
      })

      if (!resetToken) {
        return response.status(400).json({
          error: {
            code: 'INVALID_RESET_TOKEN',
            message: 'This password reset link is invalid or has expired.',
          },
        })
      }

      const update = await User.updateOne(
        { _id: resetToken.userId },
        { $set: { passwordHash } },
      )
      if (update.matchedCount !== 1) {
        throw new Error('Password reset user no longer exists')
      }

      return response.status(200).json({
        message: 'Your password has been reset. You can now log in.',
      })
    } catch (error) {
      const errorType = error instanceof Error ? error.name : 'UnknownError'
      console.error(`Password reset failed (${errorType})`)
      return response.status(503).json({
        error: {
          code: 'PASSWORD_RESET_UNAVAILABLE',
          message: 'Unable to reset your password at this time.',
        },
      })
    }
  },
)

router.post('/logout', requireAuth, (_request, response) => {
  response.clearCookie(cookieName, cookieOptions)
  return response.status(204).end()
})

router.get('/me', requireAuth, (request, response) => {
  const user = request.authUser
  if (!user) {
    return response.status(401).json({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Authentication required',
      },
    })
  }
  return response.status(200).json(user)
})

export default router

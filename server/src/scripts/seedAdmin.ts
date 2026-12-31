import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { z } from 'zod'
import { env } from '../config/env.js'
import { connectToDatabase } from '../database.js'
import { User } from '../models/User.js'

const adminSchema = z.object({
  ADMIN_NAME: z.string().trim().min(1).max(100),
  ADMIN_EMAIL: z.string().trim().email().toLowerCase(),
  ADMIN_PASSWORD: z.string().min(8),
})

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  )
}

function getErrorType(error: unknown): string {
  return error instanceof Error ? error.name : 'UnknownError'
}

async function seedAdmin() {
  const result = adminSchema.safeParse({
    ADMIN_NAME: process.env.ADMIN_NAME,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  })

  if (!result.success) {
    console.error('Invalid admin seed configuration:')
    for (const issue of result.error.issues) {
      console.error(` - ${issue.path.join('.')}: ${issue.message}`)
    }
    process.exitCode = 1
    return
  }

  let connected = false
  try {
    await connectToDatabase()
    connected = true
    await User.init()

    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = result.data
    const existingUser = await User.findOne({ email: ADMIN_EMAIL })
    if (existingUser) {
      console.log('An account with this email already exists; no changes made.')
      return
    }

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12)
    await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      passwordHash,
      role: 'admin',
    })
    console.log('Admin account created.')
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      console.log('An account with this email already exists; no changes made.')
      return
    }

    console.error(`Admin seed failed (${getErrorType(error)})`)
    process.exitCode = 1
  } finally {
    if (connected) {
      try {
        await mongoose.disconnect()
      } catch (error) {
        console.error(`Admin seed database cleanup failed (${getErrorType(error)})`)
        process.exitCode = 1
      }
    }
  }
}

void seedAdmin()

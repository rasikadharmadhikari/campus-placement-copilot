import { config } from 'dotenv'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) })

const envSchema = z.object({
  MONGODB_URI: z
    .string()
    .min(1, 'Required')
    .refine((value) => {
      try {
        const uri = new URL(value)
        return (
          (uri.protocol === 'mongodb:' || uri.protocol === 'mongodb+srv:') &&
          uri.hostname.length > 0
        )
      } catch {
        return false
      }
    }, 'Must be a valid MongoDB connection URI'),
  PORT: z
    .string()
    .default('5000')
    .transform(Number)
    .pipe(z.number().int().min(1).max(65535)),
  JWT_SECRET: z.string().min(32, 'Must be at least 32 characters'),
  CLIENT_URL: z.string().url(),
  SMTP_HOST: z.string().min(1, 'Required'),
  SMTP_PORT: z
    .string()
    .default('587')
    .transform(Number)
    .pipe(z.number().int().min(1).max(65535)),
  SMTP_USER: z.string().min(1, 'Required'),
  SMTP_PASS: z.string().min(1, 'Required'),
  SMTP_FROM: z.string().min(1, 'Required'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
})

const result = envSchema.safeParse(process.env)

if (!result.success) {
  console.error('Invalid environment configuration:')
  for (const issue of result.error.issues) {
    console.error(` - ${issue.path.join('.')}: ${issue.message}`)
  }
  process.exit(1)
}

export const env = result.data

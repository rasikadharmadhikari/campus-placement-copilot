import mongoose from 'mongoose'

export type UserRole = 'student' | 'admin'

type UserDocument = {
  name: string
  email: string
  passwordHash: string
  role: UserRole
}

const userSchema = new mongoose.Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['student', 'admin'],
      default: 'student',
      required: true,
    },
  },
  { timestamps: true },
)

export const User =
  mongoose.models.User ?? mongoose.model<UserDocument>('User', userSchema)

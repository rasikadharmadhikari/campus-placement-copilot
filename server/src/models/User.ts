import mongoose from 'mongoose'

export type UserRole = 'student' | 'admin'

export const STUDENT_BRANCHES = [
  'Computer Science',
  'Information Technology',
  'Electronics and Telecommunication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Artificial Intelligence and Data Science',
  'Artificial Intelligence and Machine Learning',
] as const

export type StudentProfile = {
  branch: (typeof STUDENT_BRANCHES)[number]
  cgpa: number
  backlogs: number
  skills: string[]
}

type UserDocument = {
  name: string
  email: string
  passwordHash: string
  role: UserRole
  profile?: StudentProfile
}

const studentProfileSchema = new mongoose.Schema<StudentProfile>(
  {
    branch: { type: String, enum: STUDENT_BRANCHES, required: true },
    cgpa: { type: Number, min: 0, max: 10, required: true },
    backlogs: {
      type: Number,
      min: 0,
      required: true,
      validate: Number.isInteger,
    },
    skills: { type: [String], required: true },
  },
  { _id: false },
)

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
    profile: { type: studentProfileSchema, default: undefined },
  },
  { timestamps: true },
)

export const User =
  mongoose.models.User ?? mongoose.model<UserDocument>('User', userSchema)

import mongoose from 'mongoose'

type PasswordResetTokenDocument = {
  userId: mongoose.Types.ObjectId
  tokenHash: string
  expiresAt: Date
}

const passwordResetTokenSchema = new mongoose.Schema<PasswordResetTokenDocument>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: true },
)

export const PasswordResetToken =
  mongoose.models.PasswordResetToken ??
  mongoose.model<PasswordResetTokenDocument>(
    'PasswordResetToken',
    passwordResetTokenSchema,
  )

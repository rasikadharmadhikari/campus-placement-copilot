import mongoose from 'mongoose'
import { env } from './config/env.js'

export async function connectToDatabase() {
  await mongoose.connect(env.MONGODB_URI)
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1
}

import app from './app.js'
import { connectToDatabase } from './database.js'
import { env } from './config/env.js'
import { User } from './models/User.js'

async function startServer() {
  try {
    await connectToDatabase()
    await User.init()
  } catch (error) {
    const errorType = error instanceof Error ? ` (${error.name})` : ''
    console.error(
      `Database startup failed${errorType}. The server was not started. Check MongoDB connectivity and the user email index.`,
    )
    process.exitCode = 1
    return
  }

  app.listen(env.PORT, () => {
    console.log(`Server listening at http://localhost:${env.PORT}`)
  })
}

void startServer()

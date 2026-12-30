import app from './app.js'
import { connectToDatabase } from './database.js'
import { env } from './config/env.js'

async function startServer() {
  try {
    await connectToDatabase()
  } catch (error) {
    const errorType = error instanceof Error ? ` (${error.name})` : ''
    console.error(
      `MongoDB connection failed${errorType}. The server was not started. Check MONGODB_URI and Atlas network access.`,
    )
    process.exitCode = 1
    return
  }

  app.listen(env.PORT, () => {
    console.log(`Server listening at http://localhost:${env.PORT}`)
  })
}

void startServer()

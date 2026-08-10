/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import roomRoutes from './routes/rooms.js'
import gameRoutes from './routes/games.js'

// for esm mode
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// load env
dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

/**
 * API Routes
 */
app.use('/api', authRoutes)
app.use('/api/rooms', roomRoutes)
app.use('/api', gameRoutes)

/**
 * Serve static files in production
 */
if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '..', 'dist')
  app.use(express.static(distPath))
  app.get('*', (req: Request, res: Response) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

/**
 * health - check if API and database are available
 */
app.use(
  '/api/health',
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Try to verify Supabase connection with a simple query
      const { supabase } = await import('./db/supabase.js');
      const { data, error } = await supabase.from('users').select('id', { count: 'exact', head: true });
      
      if (error) {
        res.status(503).json({
          success: false,
          message: 'Database connection failed',
          error: error.message
        });
        return;
      }
      
      res.status(200).json({
        success: true,
        message: 'ok',
      });
    } catch (err: any) {
      res.status(503).json({
        success: false,
        message: 'Service unavailable',
        error: err?.message || 'Unknown error'
      });
    }
  },
)

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', error)
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app

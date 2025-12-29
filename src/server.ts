import express, { Express } from 'express';
import session from 'express-session';
import cors from 'cors';
import dotenv from 'dotenv';
import { SpotifyService } from './services/spotify';
import { createAuthRoutes } from './routes/auth';
import { createApiRoutes } from './routes/api';

// Load environment variables
dotenv.config();

// Validate required environment variables
const requiredEnvVars = [
  'SPOTIFY_CLIENT_ID',
  'SPOTIFY_CLIENT_SECRET',
  'SPOTIFY_REDIRECT_URI',
  'SESSION_SECRET',
];

const missingVars = requiredEnvVars.filter((varName) => !process.env[varName]);

if (missingVars.length > 0) {
  console.error(
    `Error: Missing required environment variables: ${missingVars.join(', ')}`
  );
  console.error('Please check your .env file or environment configuration.');
  process.exit(1);
}

const app: Express = express();
const PORT = process.env.PORT || 3000;

// Session configuration
const sessionConfig: session.SessionOptions = {
  secret: process.env.SESSION_SECRET!,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
  },
};

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session(sessionConfig));

// Initialize Spotify service
const spotifyService = new SpotifyService(
  process.env.SPOTIFY_CLIENT_ID!,
  process.env.SPOTIFY_CLIENT_SECRET!,
  process.env.SPOTIFY_REDIRECT_URI!
);

// Routes
app.use('/auth', createAuthRoutes(spotifyService));
app.use('/api', createApiRoutes(spotifyService));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Spotify Liked Songs API',
    endpoints: {
      auth: {
        login: '/auth/spotify',
        callback: '/auth/spotify/callback',
        logout: '/auth/logout',
      },
      api: {
        likedSongs: '/api/liked-songs',
      },
      health: '/health',
    },
  });
});

// Error handling middleware
app.use(
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error('Error:', err);
    res.status(500).json({
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔐 Spotify Client ID: ${process.env.SPOTIFY_CLIENT_ID}`);
  console.log(`\nAvailable endpoints:`);
  console.log(`  GET  / - API information`);
  console.log(`  GET  /health - Health check`);
  console.log(`  GET  /auth/spotify - Start OAuth flow`);
  console.log(`  GET  /auth/spotify/callback - OAuth callback`);
  console.log(`  GET  /auth/logout - Logout`);
  console.log(`  GET  /api/liked-songs - Get liked songs`);
});


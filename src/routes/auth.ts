import { Router, Request, Response } from 'express';
import { SpotifyService } from '../services/spotify';

const router = Router();

// Extend Express Request to include session
declare module 'express-session' {
  interface SessionData {
    spotifyState?: string;
    spotifyTokens?: {
      accessToken: string;
      refreshToken: string;
      expiresAt: number;
    };
  }
}

/**
 * Generate a random string for state parameter
 */
function generateRandomString(length: number): string {
  const possible =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let text = '';
  for (let i = 0; i < length; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}

/**
 * GET /auth/spotify
 * Initiates OAuth flow by redirecting to Spotify authorization
 */
export function createAuthRoutes(spotifyService: SpotifyService) {
  router.get('/spotify', (req: Request, res: Response) => {
    const state = generateRandomString(16);
    req.session.spotifyState = state;

    const authUrl = spotifyService.getAuthorizationUrl(state);
    res.redirect(authUrl);
  });

  /**
   * GET /auth/spotify/callback
   * Handles OAuth callback from Spotify
   */
  router.get('/spotify/callback', async (req: Request, res: Response) => {
    const { code, state, error } = req.query;

    // Check for errors from Spotify
    if (error) {
      return res.status(400).json({
        error: 'Authorization failed',
        message: error,
      });
    }

    // Validate state parameter
    if (!state || state !== req.session.spotifyState) {
      return res.status(400).json({
        error: 'State mismatch',
        message: 'Invalid state parameter',
      });
    }

    // Check for authorization code
    if (!code || typeof code !== 'string') {
      return res.status(400).json({
        error: 'Missing authorization code',
        message: 'No authorization code provided',
      });
    }

    try {
      // Exchange code for tokens
      const tokens = await spotifyService.authorize(code);

      // Store tokens in session
      req.session.spotifyTokens = {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresAt: tokens.expiresAt,
      };

      // Clear state
      delete req.session.spotifyState;

      // Redirect to success page or return success response
      res.json({
        success: true,
        message: 'Successfully authenticated with Spotify',
      });
    } catch (error) {
      console.error('Authorization error:', error);
      res.status(500).json({
        error: 'Authorization failed',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  /**
   * GET /auth/logout
   * Logs out the user by clearing session
   */
  router.get('/logout', (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({
          error: 'Logout failed',
          message: err.message,
        });
      }
      res.json({
        success: true,
        message: 'Successfully logged out',
      });
    });
  });

  return router;
}


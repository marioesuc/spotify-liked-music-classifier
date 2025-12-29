import { Router, Request, Response } from 'express';
import { SpotifyService } from '../services/spotify';

const router = Router();

// Extend Express Request to include session
declare module 'express-session' {
  interface SessionData {
    spotifyTokens?: {
      accessToken: string;
      refreshToken: string;
      expiresAt: number;
    };
  }
}

/**
 * Middleware to check if user is authenticated
 */
function requireAuth(req: Request, res: Response, next: Function) {
  if (!req.session.spotifyTokens) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Please authenticate with Spotify first. Visit /auth/spotify',
    });
  }
  next();
}

/**
 * GET /api/liked-songs
 * Retrieves user's liked songs with optional pagination
 * Query parameters:
 *   - limit: Number of items per page (default: 50, max: 50)
 *   - offset: Offset for pagination (default: 0)
 *   - all: If true, returns all liked songs (ignores limit/offset)
 */
export function createApiRoutes(spotifyService: SpotifyService) {
  router.get(
    '/liked-songs',
    requireAuth,
    async (req: Request, res: Response) => {
      const tokens = req.session.spotifyTokens!;
      const { limit, offset, all } = req.query;

      try {
        // Check if token is expired and refresh if needed
        if (Date.now() >= tokens.expiresAt) {
          const newTokens = await spotifyService.refreshAccessToken(
            tokens.refreshToken
          );
          req.session.spotifyTokens = {
            accessToken: newTokens.accessToken,
            refreshToken: newTokens.refreshToken,
            expiresAt: newTokens.expiresAt,
          };
          spotifyService.setAccessToken(newTokens.accessToken);
        } else {
          spotifyService.setAccessToken(tokens.accessToken);
        }

        // If 'all' parameter is set, fetch all liked songs
        if (all === 'true') {
          const result = await spotifyService.getAllLikedSongs();
          return res.json({
            items: result.items.map((item) => ({
              added_at: item.added_at,
              track: {
                id: item.track.id,
                name: item.track.name,
                artists: item.track.artists.map((artist) => ({
                  id: artist.id,
                  name: artist.name,
                })),
                album: {
                  id: item.track.album.id,
                  name: item.track.album.name,
                  images: item.track.album.images,
                },
                duration_ms: item.track.duration_ms,
                popularity: item.track.popularity,
                preview_url: item.track.preview_url,
                external_urls: item.track.external_urls,
              },
            })),
            total: result.total,
          });
        }

        // Otherwise, use pagination
        const limitNum = limit
          ? Math.min(Math.max(parseInt(limit as string, 10), 1), 50)
          : 50;
        const offsetNum = offset
          ? Math.max(parseInt(offset as string, 10), 0)
          : 0;

        const response = await spotifyService.getLikedSongs(
          limitNum,
          offsetNum
        );

        res.json({
          items: response.items.map((item) => ({
            added_at: item.added_at,
            track: {
              id: item.track.id,
              name: item.track.name,
              artists: item.track.artists.map((artist) => ({
                id: artist.id,
                name: artist.name,
              })),
              album: {
                id: item.track.album.id,
                name: item.track.album.name,
                images: item.track.album.images,
              },
              duration_ms: item.track.duration_ms,
              popularity: item.track.popularity,
              preview_url: item.track.preview_url,
              external_urls: item.track.external_urls,
            },
          })),
          total: response.total,
          limit: response.limit,
          offset: response.offset,
          next: response.next,
          previous: response.previous,
        });
      } catch (error) {
        console.error('Error fetching liked songs:', error);
        res.status(500).json({
          error: 'Failed to fetch liked songs',
          message: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
  );

  return router;
}


import SpotifyWebApi from 'spotify-web-api-node';

export interface SpotifyTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export class SpotifyService {
  private spotifyApi: SpotifyWebApi;

  constructor(clientId: string, clientSecret: string, redirectUri: string) {
    this.spotifyApi = new SpotifyWebApi({
      clientId,
      clientSecret,
      redirectUri,
    });
  }

  /**
   * Get the authorization URL for OAuth flow
   */
  getAuthorizationUrl(state: string): string {
    const scopes = ['user-library-read'];
    return this.spotifyApi.createAuthorizeURL(scopes, state);
  }

  /**
   * Exchange authorization code for access and refresh tokens
   */
  async authorize(code: string): Promise<SpotifyTokens> {
    try {
      const data = await this.spotifyApi.authorizationCodeGrant(code);
      const { access_token, refresh_token, expires_in } = data.body;

      return {
        accessToken: access_token,
        refreshToken: refresh_token || '',
        expiresAt: Date.now() + expires_in * 1000,
      };
    } catch (error) {
      throw new Error(`Failed to authorize: ${error}`);
    }
  }

  /**
   * Set access token for API calls
   */
  setAccessToken(accessToken: string): void {
    this.spotifyApi.setAccessToken(accessToken);
  }

  /**
   * Refresh the access token using refresh token
   */
  async refreshAccessToken(refreshToken: string): Promise<SpotifyTokens> {
    try {
      this.spotifyApi.setRefreshToken(refreshToken);
      const data = await this.spotifyApi.refreshAccessToken();
      const { access_token, expires_in } = data.body;

      return {
        accessToken: access_token,
        refreshToken: refreshToken,
        expiresAt: Date.now() + expires_in * 1000,
      };
    } catch (error) {
      throw new Error(`Failed to refresh token: ${error}`);
    }
  }

  /**
   * Get user's liked songs with pagination support
   */
  async getLikedSongs(limit: number = 50, offset: number = 0) {
    try {
      const response = await this.spotifyApi.getMySavedTracks({
        limit,
        offset,
      });
      return response.body;
    } catch (error) {
      throw new Error(`Failed to get liked songs: ${error}`);
    }
  }

  /**
   * Get all user's liked songs (handles pagination automatically)
   */
  async getAllLikedSongs() {
    const allTracks: SpotifyApi.SavedTrackObject[] = [];
    let offset = 0;
    const limit = 50;
    let hasMore = true;

    while (hasMore) {
      try {
        const response = await this.spotifyApi.getMySavedTracks({
          limit,
          offset,
        });

        const { items, next } = response.body;
        allTracks.push(...items);

        if (next) {
          offset += limit;
        } else {
          hasMore = false;
        }
      } catch (error) {
        throw new Error(`Failed to get all liked songs: ${error}`);
      }
    }

    return {
      items: allTracks,
      total: allTracks.length,
    };
  }
}


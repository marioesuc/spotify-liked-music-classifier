# Spotify Liked Songs Classifier

A Node.js/TypeScript Express server that authenticates users via Spotify OAuth 2.0 and provides a GET endpoint to retrieve their liked songs.

## Prerequisites

- Node.js (v18 or higher recommended)
- pnpm (package manager)
- A Spotify Developer account
- A Spotify App registered in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard/applications)

## Setup

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Spotify Developer Setup

1. Go to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard/applications)
2. Click "Create an App"
3. Fill in the app details:
   - App name: Your app name
   - App description: Description of your app
   - Redirect URI: `http://localhost:3000/auth/spotify/callback` (for local development)
4. After creation, note your **Client ID** and **Client Secret**

### 3. Environment Configuration

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` and fill in your Spotify credentials:

```env
SPOTIFY_CLIENT_ID=your_spotify_client_id_here
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret_here
SPOTIFY_REDIRECT_URI=http://localhost:3000/auth/spotify/callback
SESSION_SECRET=your_random_session_secret_here
PORT=3000
NODE_ENV=development
```

**Important Notes:**
- The `SPOTIFY_REDIRECT_URI` must exactly match the redirect URI configured in your Spotify app settings
- Generate a secure `SESSION_SECRET` using: `openssl rand -base64 32`

## Running the Server

### Development Mode

```bash
pnpm dev
```

The server will start on `http://localhost:3000` (or the port specified in your `.env` file).

### Production Mode

```bash
pnpm build
pnpm start
```

## API Endpoints

### Authentication

#### `GET /auth/spotify`
Initiates the OAuth flow by redirecting the user to Spotify's authorization page.

**Usage:**
```
http://localhost:3000/auth/spotify
```

#### `GET /auth/spotify/callback`
Handles the OAuth callback from Spotify. This endpoint is called automatically by Spotify after user authorization.

**Response:**
```json
{
  "success": true,
  "message": "Successfully authenticated with Spotify"
}
```

#### `GET /auth/logout`
Logs out the user by clearing the session.

**Response:**
```json
{
  "success": true,
  "message": "Successfully logged out"
}
```

### API

#### `GET /api/liked-songs`
Retrieves the authenticated user's liked songs.

**Authentication:** Required (user must be authenticated via `/auth/spotify`)

**Query Parameters:**
- `limit` (optional): Number of items per page (default: 50, max: 50)
- `offset` (optional): Offset for pagination (default: 0)
- `all` (optional): If set to `true`, returns all liked songs, ignoring limit/offset

**Examples:**

Get first 50 liked songs:
```
GET /api/liked-songs
```

Get next 50 songs:
```
GET /api/liked-songs?limit=50&offset=50
```

Get all liked songs:
```
GET /api/liked-songs?all=true
```

**Response:**
```json
{
  "items": [
    {
      "added_at": "2024-01-01T00:00:00Z",
      "track": {
        "id": "track_id",
        "name": "Track Name",
        "artists": [
          {
            "id": "artist_id",
            "name": "Artist Name"
          }
        ],
        "album": {
          "id": "album_id",
          "name": "Album Name",
          "images": [
            {
              "url": "https://...",
              "height": 640,
              "width": 640
            }
          ]
        },
        "duration_ms": 200000,
        "popularity": 75,
        "preview_url": "https://...",
        "external_urls": {
          "spotify": "https://open.spotify.com/track/..."
        }
      }
    }
  ],
  "total": 100,
  "limit": 50,
  "offset": 0,
  "next": "https://api.spotify.com/v1/me/tracks?offset=50&limit=50",
  "previous": null
}
```

### Utility

#### `GET /health`
Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### `GET /`
Returns API information and available endpoints.

## OAuth Flow

1. User visits `/auth/spotify`
2. User is redirected to Spotify's authorization page
3. User logs in and grants permissions
4. Spotify redirects back to `/auth/spotify/callback` with an authorization code
5. Server exchanges the code for access and refresh tokens
6. Tokens are stored in the session
7. User can now access `/api/liked-songs` with their authenticated session

## Features

- **OAuth 2.0 Authentication**: Secure authentication using Spotify's OAuth 2.0 flow
- **Session Management**: Server-side session storage for tokens
- **Token Refresh**: Automatic token refresh when access tokens expire
- **Pagination Support**: Built-in pagination for large libraries
- **Type Safety**: Full TypeScript support with type definitions
- **Error Handling**: Comprehensive error handling and validation

## Project Structure

```
spotify-liked-music-classifier/
├── src/
│   ├── server.ts          # Main server entry point
│   ├── routes/
│   │   ├── auth.ts        # OAuth routes
│   │   └── api.ts         # API endpoints
│   └── services/
│       └── spotify.ts     # Spotify API service
├── .env.example           # Environment variables template
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## Development

### Scripts

- `pnpm dev` - Start development server with hot reload
- `pnpm build` - Build TypeScript to JavaScript
- `pnpm start` - Start production server

### TypeScript

The project uses TypeScript for type safety. Configuration is in `tsconfig.json`.

## Troubleshooting

### "Missing required environment variables"
Make sure your `.env` file exists and contains all required variables (see `.env.example`).

### "State mismatch" error
This usually happens if the session expires or is cleared. Try authenticating again.

### "Unauthorized" error on `/api/liked-songs`
Make sure you've authenticated first by visiting `/auth/spotify`.

### Redirect URI mismatch
Ensure the `SPOTIFY_REDIRECT_URI` in your `.env` file exactly matches the redirect URI configured in your Spotify app settings.

## License

ISC


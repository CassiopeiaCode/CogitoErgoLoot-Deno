/**
 * Auth Service
 * 
 * Handles OAuth authentication with linux.do.
 * Manages user sessions and authentication state.
 * 
 * Requirements: 1.1, 1.2, 1.4, 9.1
 */

import { upsertUser, getUserById, type User } from "../db/queries.ts";

// OAuth configuration from environment variables
interface OAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authorizationEndpoint: string;
  tokenEndpoint: string;
  userInfoEndpoint: string;
  proxy?: string;
}

/**
 * Get OAuth configuration from environment variables
 */
function getOAuthConfig(): OAuthConfig {
  const clientId = Deno.env.get("OAUTH_CLIENT_ID");
  const clientSecret = Deno.env.get("OAUTH_CLIENT_SECRET");
  const redirectUri = Deno.env.get("OAUTH_REDIRECT_URI") || "http://localhost:8000/api/auth/callback";
  const proxy = Deno.env.get("OAUTH_PROXY"); // e.g., "socks5://127.0.0.1:1080" or "http://127.0.0.1:7890"
  
  // linux.do OAuth endpoints
  const baseUrl = Deno.env.get("OAUTH_BASE_URL") || "https://connect.linux.do";
  
  if (!clientId || !clientSecret) {
    console.warn("OAuth credentials not configured. Set OAUTH_CLIENT_ID and OAUTH_CLIENT_SECRET environment variables.");
  }
  
  if (proxy) {
    console.log(`   OAuth proxy configured: ${proxy}`);
  }
  
  return {
    clientId: clientId || "",
    clientSecret: clientSecret || "",
    redirectUri,
    authorizationEndpoint: `${baseUrl}/oauth2/authorize`,
    tokenEndpoint: `${baseUrl}/oauth2/token`,
    userInfoEndpoint: `${baseUrl}/api/user`,
    proxy,
  };
}

// Session storage (in-memory for simplicity, should use Redis in production)
interface SessionData {
  userId: string;
  username: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  createdAt: number;
}

const sessions = new Map<string, SessionData>();

// Session configuration
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Generate a secure random session token
 */
function generateSessionToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Generate a secure random state parameter for OAuth
 */
function generateState(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Store pending OAuth states to prevent CSRF attacks
const pendingStates = new Map<string, { createdAt: number }>();
const STATE_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Generate the OAuth authorization URL
 * 
 * @returns Object containing the authorization URL and state parameter
 * 
 * Requirements: 1.1 - Redirect to linux.do OAuth login
 */
export function getAuthorizationUrl(): { url: string; state: string } {
  const config = getOAuthConfig();
  const state = generateState();
  
  // Store state for validation
  pendingStates.set(state, { createdAt: Date.now() });
  
  // Clean up expired states
  cleanupExpiredStates();
  
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "read",
    state,
  });
  
  const url = `${config.authorizationEndpoint}?${params.toString()}`;
  
  return { url, state };
}

/**
 * Clean up expired OAuth states
 */
function cleanupExpiredStates(): void {
  const now = Date.now();
  for (const [state, data] of pendingStates.entries()) {
    if (now - data.createdAt > STATE_EXPIRY_MS) {
      pendingStates.delete(state);
    }
  }
}

/**
 * Validate OAuth state parameter
 */
function validateState(state: string): boolean {
  const data = pendingStates.get(state);
  if (!data) {
    return false;
  }
  
  // Check if state has expired
  if (Date.now() - data.createdAt > STATE_EXPIRY_MS) {
    pendingStates.delete(state);
    return false;
  }
  
  // Remove used state
  pendingStates.delete(state);
  return true;
}

/**
 * Token response from OAuth provider
 */
interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string;
}

/**
 * User info response from OAuth provider
 */
interface UserInfoResponse {
  id: number | string;
  username: string;
  name?: string;
  email?: string;
  avatar_url?: string;
}

/**
 * Handle OAuth callback and exchange code for tokens
 * 
 * @param code - Authorization code from OAuth provider
 * @param state - State parameter for CSRF validation
 * @returns Session token and user information
 * 
 * Requirements: 
 * - 1.2: Store user_id and username in session
 * - 1.4: Display error message if authentication fails
 * - 9.1: Store user in database
 */
export async function handleCallback(
  code: string,
  state: string
): Promise<{ sessionToken: string; user: User }> {
  // Validate state parameter
  if (!validateState(state)) {
    throw new AuthError("Invalid or expired state parameter", "INVALID_STATE");
  }
  
  const config = getOAuthConfig();
  
  // Exchange code for tokens
  const tokenResponse = await exchangeCodeForTokens(code, config);
  
  // Get user info from OAuth provider
  const userInfo = await fetchUserInfo(tokenResponse.access_token, config);
  
  // Store or update user in database
  const userId = String(userInfo.id);
  const user = upsertUser(userId, userInfo.username);
  
  // Create session
  const sessionToken = generateSessionToken();
  const sessionData: SessionData = {
    userId: user.id,
    username: user.username,
    accessToken: tokenResponse.access_token,
    refreshToken: tokenResponse.refresh_token,
    expiresAt: Date.now() + SESSION_DURATION_MS,
    createdAt: Date.now(),
  };
  
  sessions.set(sessionToken, sessionData);
  
  // Clean up expired sessions periodically
  cleanupExpiredSessions();
  
  return { sessionToken, user };
}

/**
 * Create a fetch function with optional proxy support
 */
function createProxiedFetch(proxy?: string): typeof fetch {
  if (!proxy) {
    return fetch;
  }
  
  // Deno supports HTTP_PROXY/HTTPS_PROXY environment variables natively
  // For programmatic proxy, we use Deno.createHttpClient
  try {
    const client = Deno.createHttpClient({
      proxy: { url: proxy },
    });
    
    return (input: string | URL | Request, init?: RequestInit) => {
      return fetch(input, { ...init, client });
    };
  } catch (err) {
    console.warn("Failed to create proxy client, falling back to direct connection:", err);
    return fetch;
  }
}

/**
 * Exchange authorization code for access tokens
 */
async function exchangeCodeForTokens(
  code: string,
  config: OAuthConfig
): Promise<TokenResponse> {
  const params = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: config.redirectUri,
    client_id: config.clientId,
    client_secret: config.clientSecret,
  });
  
  const proxiedFetch = createProxiedFetch(config.proxy);
  
  const response = await proxiedFetch(config.tokenEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Accept": "application/json",
    },
    body: params.toString(),
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error("Token exchange failed:", response.status, errorText);
    throw new AuthError(
      `Failed to exchange code for tokens: ${response.status}`,
      "TOKEN_EXCHANGE_FAILED"
    );
  }
  
  const data = await response.json() as TokenResponse;
  
  if (!data.access_token) {
    throw new AuthError("No access token in response", "NO_ACCESS_TOKEN");
  }
  
  return data;
}

/**
 * Fetch user information from OAuth provider
 */
async function fetchUserInfo(
  accessToken: string,
  config: OAuthConfig
): Promise<UserInfoResponse> {
  const proxiedFetch = createProxiedFetch(config.proxy);
  
  const response = await proxiedFetch(config.userInfoEndpoint, {
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Accept": "application/json",
    },
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error("User info fetch failed:", response.status, errorText);
    throw new AuthError(
      `Failed to fetch user info: ${response.status}`,
      "USER_INFO_FAILED"
    );
  }
  
  const data = await response.json() as UserInfoResponse;
  
  if (!data.id || !data.username) {
    throw new AuthError("Invalid user info response", "INVALID_USER_INFO");
  }
  
  return data;
}

/**
 * Validate a session token and return user information
 * 
 * @param sessionToken - The session token to validate
 * @returns User object if session is valid, null otherwise
 * 
 * Requirements: 1.3 - Display username in interface (requires valid session)
 */
export function validateSession(sessionToken: string): User | null {
  const sessionData = sessions.get(sessionToken);
  
  if (!sessionData) {
    return null;
  }
  
  // Check if session has expired
  if (Date.now() > sessionData.expiresAt) {
    sessions.delete(sessionToken);
    return null;
  }
  
  // Get fresh user data from database
  const user = getUserById(sessionData.userId);
  
  if (!user) {
    // User no longer exists, invalidate session
    sessions.delete(sessionToken);
    return null;
  }
  
  return user;
}

/**
 * Get session data without database lookup
 * Useful for quick session checks
 */
export function getSessionData(sessionToken: string): SessionData | null {
  const sessionData = sessions.get(sessionToken);
  
  if (!sessionData) {
    return null;
  }
  
  // Check if session has expired
  if (Date.now() > sessionData.expiresAt) {
    sessions.delete(sessionToken);
    return null;
  }
  
  return sessionData;
}

/**
 * Invalidate a session (logout)
 * 
 * @param sessionToken - The session token to invalidate
 * @returns true if session was found and invalidated, false otherwise
 */
export function invalidateSession(sessionToken: string): boolean {
  return sessions.delete(sessionToken);
}

/**
 * Clean up expired sessions
 */
function cleanupExpiredSessions(): void {
  const now = Date.now();
  for (const [token, data] of sessions.entries()) {
    if (now > data.expiresAt) {
      sessions.delete(token);
    }
  }
}

/**
 * Get the number of active sessions (for monitoring)
 */
export function getActiveSessionCount(): number {
  cleanupExpiredSessions();
  return sessions.size;
}

/**
 * Custom error class for authentication errors
 */
export class AuthError extends Error {
  code: string;
  
  constructor(message: string, code: string) {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
}

/**
 * Check if OAuth is properly configured
 */
export function isOAuthConfigured(): boolean {
  const config = getOAuthConfig();
  return Boolean(config.clientId && config.clientSecret);
}

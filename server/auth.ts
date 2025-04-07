import { Express, Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as LocalStrategy } from 'passport-local';
import expressSession from 'express-session';
import { OAuth2Client } from 'google-auth-library';
import { storage } from './storage';

// Create a Google OAuth client for token verification
const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

// Function to verify Google ID token
async function verifyGoogleToken(token: string) {
  console.log('Verifying Google token...');
  console.log('Using Client ID:', process.env.GOOGLE_CLIENT_ID ? 'Present (hidden)' : 'Missing');
  
  try {
    if (!process.env.GOOGLE_CLIENT_ID) {
      console.error('GOOGLE_CLIENT_ID environment variable is not set');
      return null;
    }
    
    // Debug info about the token without revealing sensitive data
    console.log('Token format check:', {
      isString: typeof token === 'string',
      length: token ? token.length : 0,
      startsWithEyJh: token ? token.startsWith('eyJ') : false, // JWT tokens typically start with 'eyJ'
    });
    
    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    
    console.log('Token verification successful');
    
    // Debug information about the verified payload (omitting sensitive details)
    const payload = ticket.getPayload();
    if (payload) {
      console.log('Payload information:', {
        hasSubject: !!payload.sub,
        hasEmail: !!payload.email,
        emailVerified: payload.email_verified,
        hasName: !!payload.name,
        hasPicture: !!payload.picture,
      });
    }
    
    return ticket;
  } catch (error) {
    console.error('Error verifying Google token:', error);
    // Log more details about the error for debugging
    if (error instanceof Error) {
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    return null;
  }
}

// Setup auth middleware for Express
export function setupAuth(app: Express) {
  // Skip auth setup for local development if SKIP_AUTH is set
  if (process.env.SKIP_AUTH === 'true' && process.env.NODE_ENV === 'development') {
    console.log('⚠️ Authentication is DISABLED for local development');
    
    // Add a simple middleware to provide a mock authenticated user
    app.use((req: any, res, next) => {
      // Add a mock user to the request
      req.isAuthenticated = function() { return true; };
      req.user = {
        id: 1,
        username: 'devuser',
        fullName: 'Development User',
        email: 'dev@example.com',
        googleId: null
      };
      next();
    });
    
    // Add mock auth routes
    app.get('/api/auth/google', (req, res) => {
      res.redirect('/post-preview');
    });
    
    app.get('/api/auth/logout', (req, res) => {
      res.redirect('/');
    });
    
    return;
  }
  
  // Setup session
  app.use(expressSession({
    secret: process.env.SESSION_SECRET || 'instagram-app-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to false for Replit environment with HTTP
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  }));

  // Initialize passport
  app.use(passport.initialize());
  app.use(passport.session());

  // Configure passport with Google Strategy
  // Determine the base URL for callback
  const baseUrl = process.env.BASE_URL || 
                  (process.env.REPL_SLUG && process.env.REPL_OWNER 
                    ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`
                    : 'https://localhost:5000');
  
  console.log('==== IMPORTANT: Google Auth Configuration ====');
  console.log('Current server URL (add this to Google Cloud Console authorized origins):', baseUrl);
  console.log('Callback URL (add this to authorized redirect URIs):', `${baseUrl}/api/auth/google/callback`);
  console.log('Google client credentials status:', {
    clientID: process.env.GOOGLE_CLIENT_ID ? 'Set (✓)' : 'Missing (✗)',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ? 'Set (✓)' : 'Missing (✗)',
  });
  console.log('==============================================');
  
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackURL: `${baseUrl}/api/auth/google/callback`,
    scope: ['profile', 'email']
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      // Check if user exists in our database
      let user = await storage.getUserByGoogleId(profile.id);
      
      if (!user) {
        // Create a new user if doesn't exist
        const email = profile.emails && profile.emails[0] ? profile.emails[0].value : '';
        const displayName = profile.displayName || '';
        
        // Generate a unique username based on displayName (simple approach)
        let username = displayName.toLowerCase().replace(/\s+/g, '') + Math.floor(Math.random() * 1000);
        
        // Check if username exists, and if so, add a random number
        while (await storage.getUserByUsername(username)) {
          username = displayName.toLowerCase().replace(/\s+/g, '') + Math.floor(Math.random() * 10000);
        }
        
        user = await storage.createUser({
          username,
          fullName: displayName,
          email,
          googleId: profile.id,
          profilePicture: profile.photos && profile.photos[0] ? profile.photos[0].value : null
        });
      }
      
      // Return the user
      return done(null, user);
    } catch (error) {
      return done(error as Error);
    }
  }));

  // Configure passport with Local Strategy for development
  passport.use(new LocalStrategy({
    usernameField: 'username',
  }, async (username, password, done) => {
    try {
      // For development, just create or fetch a test user
      let user = await storage.getUserByUsername(username);
      
      if (!user) {
        // Create a new dev user if it doesn't exist
        user = await storage.createUser({
          username,
          fullName: `${username} (Dev)`,
          email: `${username}@example.com`,
          googleId: null,
          profilePicture: null
        });
      }
      
      return done(null, user);
    } catch (error) {
      return done(error as Error);
    }
  }));

  // Serialize user into the session
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  // Deserialize user from the session
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  // Auth routes
  app.get('/api/auth/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
  );

  app.get('/api/auth/google/callback',
    passport.authenticate('google', { failureRedirect: '/login' }),
    (req, res) => {
      // Successful authentication, redirect to post preview or home
      res.redirect('/post-preview');
    }
  );

  // Logout route
  app.get('/api/auth/logout', (req, res, next) => {
    req.logout((err) => {
      if (err) { return next(err); }
      res.redirect('/');
    });
  });

  // Development login route
  app.post('/api/auth/dev-login', 
    passport.authenticate('local'),
    (req, res) => {
      res.json({ 
        authenticated: true,
        user: req.user
      });
    }
  );
  
  // Google token validation endpoint
  app.post('/api/auth/google/token', async (req, res) => {
    console.log('Received token validation request');
    
    try {
      const { token } = req.body;
      
      if (!token) {
        console.log('Token missing in request');
        return res.status(400).json({ error: 'Token is required' });
      }
      
      console.log('Token received, verifying with Google...');
      
      // Verify the token with Google
      const ticket = await verifyGoogleToken(token);
      
      if (!ticket) {
        console.log('Token verification failed - invalid token');
        return res.status(401).json({ error: 'Invalid token' });
      }
      
      const payload = ticket.getPayload();
      
      if (!payload) {
        console.log('Token verification failed - invalid payload');
        return res.status(401).json({ error: 'Invalid token payload' });
      }
      
      console.log('Token verified successfully');
      const { sub: googleId, email, name, picture } = payload;
      console.log('User info from token:', { googleId, email: email || 'not provided', name: name || 'not provided' });
      
      // Find or create user
      let user = await storage.getUserByGoogleId(googleId);
      
      if (!user) {
        console.log('Creating new user with Google ID:', googleId);
        // Create username from email (before @)
        let username = email?.split('@')[0] || `user_${Math.floor(Math.random() * 10000)}`;
        
        // Check if username exists, and if so, add a random number
        while (await storage.getUserByUsername(username)) {
          // Safely extract email prefix or use default
          const emailPrefix = typeof email === 'string' && email.includes('@') 
            ? email.split('@')[0] 
            : 'user';
          username = emailPrefix + Math.floor(Math.random() * 10000);
        }
        
        // Create new user
        user = await storage.createUser({
          username,
          fullName: name || username,
          email: email || null,
          googleId,
          profilePicture: picture || null
        });
        console.log('New user created:', { id: user.id, username: user.username });
      } else {
        console.log('Existing user found:', { id: user.id, username: user.username });
      }
      
      // Log the user in
      req.login(user, (err) => {
        if (err) {
          console.error('Login error:', err);
          return res.status(500).json({ error: 'Failed to log in user' });
        }
        console.log('User successfully logged in');
        return res.json({ success: true, user });
      });
    } catch (error) {
      console.error('Google token validation error:', error);
      return res.status(500).json({ error: 'Failed to validate Google token' });
    }
  });
  
  // API route to check authentication status
  app.get('/api/auth/status', (req, res) => {
    res.json({ 
      authenticated: req.isAuthenticated(),
      user: req.user
    });
  });

  // Middleware to ensure authentication for protected routes
  app.use('/api/protected', ensureAuthenticated);
}

// Middleware to ensure a user is authenticated
function ensureAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }
  
  // If not authenticated, send 401 Unauthorized
  res.status(401).json({ error: "Authentication required" });
}
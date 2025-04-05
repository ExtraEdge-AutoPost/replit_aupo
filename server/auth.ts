import { Express, Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as LocalStrategy } from 'passport-local';
import expressSession from 'express-session';
import { storage } from './storage';

// Setup auth middleware for Express
export function setupAuth(app: Express) {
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
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackURL: 'https://d8f1a05e-e1ae-4420-af47-45215c875af5-00-1smqf3ttnvnen.kirk.replit.dev/api/auth/google/callback',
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
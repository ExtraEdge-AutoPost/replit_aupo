import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import session from 'express-session';
import { Express } from 'express';
import { storage } from './storage';
import { insertUserSchema } from '../shared/schema';

// Configure passport for Google OAuth
passport.use(new GoogleStrategy({
    clientID: '807983507402-usfkkj3huobb63lrtj0p4t60sbuf41sq.apps.googleusercontent.com',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    callbackURL: '/auth/google/callback'
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      // Check if user exists by googleId
      let user = await storage.getUserByGoogleId(profile.id);
      
      if (!user) {
        // Try to find by email if available
        const email = profile.emails && profile.emails.length > 0 ? profile.emails[0].value : '';
        if (email) {
          user = await storage.getUserByEmail(email);
        }
        
        if (!user) {
          // Create a new user if they don't exist
          const userData = insertUserSchema.parse({
            username: `user_${profile.id}`, // Create a username based on Google ID
            email: email,
            fullName: profile.displayName,
            googleId: profile.id,
            profilePicture: profile.photos && profile.photos.length > 0 ? profile.photos[0].value : undefined
          });
          
          user = await storage.createUser(userData);
        } else {
          // Update existing user with Google information
          user = await storage.updateUser(user.id, {
            googleId: profile.id,
            profilePicture: profile.photos && profile.photos.length > 0 ? profile.photos[0].value : undefined
          });
        }
      }
      
      done(null, user);
    } catch (error) {
      done(error as Error);
    }
  }
));

// Serialize and deserialize user instances to and from the session
passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id: number, done) => {
  try {
    const user = await storage.getUser(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Setup auth middleware for Express
export function setupAuth(app: Express) {
  // Setup session middleware
  app.use(session({
    secret: 'instaauto-secret-key', // Should be in environment variable in production
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production', // Only use secure cookies in production
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  }));

  // Initialize passport and session
  app.use(passport.initialize());
  app.use(passport.session());

  // Auth routes
  app.get('/auth/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
  );

  app.get('/auth/google/callback', 
    passport.authenticate('google', { 
      failureRedirect: '/login-failed',
      successRedirect: '/'
    })
  );

  app.get('/auth/logout', (req, res) => {
    req.logout(() => {
      res.redirect('/');
    });
  });

  // API route to check authentication status
  app.get('/api/auth/status', (req, res) => {
    if (req.isAuthenticated()) {
      res.json({ 
        authenticated: true, 
        user: req.user 
      });
    } else {
      res.json({ authenticated: false });
    }
  });
}
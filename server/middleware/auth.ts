import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Define the structure of the JWT payload
interface JwtPayload {
  userId: number;
  email: string;
  iat: number; // Issued at timestamp
  exp: number; // Expiration timestamp
}

// Extend the Express Request interface to include the user property
export interface AuthenticatedRequest extends Request {
  user?: JwtPayload; // Make user optional or define a specific type
}

// Load JWT secret from environment
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET is not defined in environment variables.');
  process.exit(1); // Exit if secret is not set
}

export const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Expect "Bearer TOKEN"

  if (token == null) {
    // No token provided
    return res.status(401).json({ success: false, error: 'Authentication required: No token provided.' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      console.warn('JWT Verification Error:', err.message); // Log verification errors
      // Token is invalid or expired
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, error: 'Authentication failed: Token expired.' });
      }
      return res.status(403).json({ success: false, error: 'Authentication failed: Invalid token.' }); // Forbidden
    }

    // Token is valid, attach payload to request object
    req.user = decoded as JwtPayload;
    console.log(`Authenticated user ID: ${req.user.userId}`); // Log successful authentication

    next(); // Proceed to the next middleware or route handler
  });
}; 
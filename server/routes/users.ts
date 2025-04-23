import { Router, Request, Response } from "express";
import { storage } from "../storage";

const router = Router();

// Helper function to parse ID from request params
const parseIdParam = (param: string): number => {
  const id = parseInt(param, 10);
  if (isNaN(id)) {
    throw new Error('Invalid ID parameter');
  }
  return id;
};

// GET user info by ID
router.get('/user/:userId', async (req: Request, res: Response) => {
  const { userId: userIdParam } = req.params;
  try {
    const userId = parseIdParam(userIdParam);
    console.log(`Getting user info for ID: ${userId}`); // Info log
    
    const user = await storage.getUser(userId);
    if (!user) {
      console.warn(`Get user info: User not found for ID: ${userId}`); // Warn log
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    // Exclude password before sending response
    const { password: _, ...userWithoutPassword } = user;
    console.log(`Successfully retrieved info for user ID: ${userId}`); // Info log

    res.status(200).json({
      success: true,
      user: userWithoutPassword
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`Error getting user info for param "${userIdParam}":`, error); // Error log
    if (message === 'Invalid ID parameter') {
        res.status(400).json({ success: false, error: 'Invalid user ID format.' });
    } else {
        res.status(500).json({ success: false, error: 'Failed to get user information', details: message });
    }
  }
});

// DELETE user account by ID
router.delete('/users/:userId', async (req: Request, res: Response) => {
  const { userId: userIdParam } = req.params;
  try {
    const userId = parseIdParam(userIdParam);
    console.log(`Attempting to delete user account ID: ${userId}`); // Info log

    // Check if user exists before attempting delete for better feedback, though delete is idempotent
    const user = await storage.getUser(userId);
    if (!user) {
      console.warn(`Delete user warning: User not found for ID: ${userId}. Proceeding with delete attempt.`); // Warn log
      // You could return 404 here, but DELETE is often idempotent
      // return res.status(404).json({ success: false, error: 'User not found' });
    }

    // Delete the user (storage layer should handle cascading deletes or related entity cleanup)
    await storage.deleteUser(userId);
    console.log(`Successfully deleted user account ID: ${userId}`); // Info log
    
    res.status(200).json({ 
      success: true, 
      message: 'User account deleted successfully' 
      // Note: Associated media files should be handled by storage.deleteUser indirectly via storage.deletePost
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`Error deleting user account for param "${userIdParam}":`, error); // Error log
    if (message === 'Invalid ID parameter') {
        res.status(400).json({ success: false, error: 'Invalid user ID format.' });
    } else {
        res.status(500).json({ success: false, error: 'Failed to delete user account', details: message });
    }
  }
});

export default router; 
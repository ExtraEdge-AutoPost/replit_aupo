import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, Auth, setPersistence, browserLocalPersistence } from "firebase/auth";

// Required Firebase config keys
const REQUIRED_KEYS = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID'];

// Verify all required Firebase config keys are available
const missingKeys = REQUIRED_KEYS.filter(key => !import.meta.env[key]);
if (missingKeys.length > 0) {
  console.error(`Missing required Firebase configuration: ${missingKeys.join(', ')}`);
  // This helps avoid a blank page by showing the error instead
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
      const root = document.getElementById('root');
      if (root) {
        root.innerHTML = `
          <div style="font-family: system-ui, -apple-system, sans-serif; padding: 2rem; max-width: 600px; margin: 0 auto; text-align: center;">
            <h1 style="color: #e11d48;">Firebase Configuration Error</h1>
            <p>The application is missing required Firebase configuration.</p>
            <p>Missing: ${missingKeys.join(', ')}</p>
            <p>Please add the required environment variables in your Replit secrets.</p>
          </div>
        `;
      }
    });
  }
}

// Generate authDomain from projectId when not explicitly provided
const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || '';
const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`;
const storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${projectId}.appspot.com`;

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: authDomain,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: projectId,
  storageBucket: storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID, // Fixed typo in VITE_FIREBASE_MEASUREMENT_ID
};

// Initialize with null values
let auth: Auth | null = null;
let provider: GoogleAuthProvider | null = null;

// Function to get a new GoogleAuthProvider - used when provider is null
export function getGoogleProvider(): GoogleAuthProvider {
  return new GoogleAuthProvider();
}

// Initialize Firebase only if required keys are available
if (!missingKeys.length) {
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    
    // Set persistence to local storage to keep users logged in
    setPersistence(auth, browserLocalPersistence)
      .then(() => {
        console.log("Firebase auth persistence set to local.");
        // Initialize the Google provider after setting persistence
        provider = new GoogleAuthProvider(); 
      })
      .catch((error) => {
        console.error("Error setting Firebase auth persistence:", error);
      });

    console.log("Firebase initialized successfully");
  } catch (error: any) {
    console.error("Error initializing Firebase:", error);
    const errorMessage = error?.message || String(error);
    
    // Show error in UI rather than crashing with a blank page
    if (typeof document !== 'undefined') {
      document.addEventListener('DOMContentLoaded', () => {
        const root = document.getElementById('root');
        if (root) {
          root.innerHTML = `
            <div style="font-family: system-ui, -apple-system, sans-serif; padding: 2rem; max-width: 600px; margin: 0 auto; text-align: center;">
              <h1 style="color: #e11d48;">Firebase Initialization Error</h1>
              <p>There was a problem initializing Firebase:</p>
              <p style="color: #64748b; background: #f1f5f9; padding: 1rem; border-radius: 0.375rem; text-align: left; overflow-wrap: break-word;">${errorMessage}</p>
              <p>Please check your Firebase configuration.</p>
            </div>
          `;
        }
      });
    }
  }
}

export { auth, provider };

import React from 'react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom'; // Assuming you use react-router
import metaLinkImage from '@/assets/meta-link.png'; // Adjust path as needed

const ConnectMetaPage: React.FC = () => {
  const handleConnect = () => {
    // TODO: Implement the logic to connect the Meta account (e.g., OAuth flow)
    console.log("Connect Account button clicked"); 
    // Example: Redirect to backend endpoint that starts OAuth
    // window.location.href = '/api/auth/meta/connect'; 
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full text-center">
        <h1 className="text-2xl font-semibold text-gray-800 mb-6">
          To post on Instagram, please link your Meta account.
        </h1>
        
        <div className="mb-8 flex justify-center">
          <img 
            src={metaLinkImage} 
            alt="Link Facebook and Instagram" 
            className="max-w-full h-auto" 
            style={{ maxWidth: '400px' }} // Optional: constrain image size
          />
        </div>

        <Button 
          onClick={handleConnect}
          className="bg-blue-600 hover:bg-blue-700 text-white w-full"
        >
          Connect Account
        </Button>
        
        {/* Optional: Add a link to go back or skip */}
        <Link to="/post-preview" className="mt-4 inline-block text-sm text-gray-500 hover:text-gray-700">
          Maybe later
        </Link>
      </div>
    </div>
  );
};

export default ConnectMetaPage; 
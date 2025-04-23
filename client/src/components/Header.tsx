import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { FiMenu, FiX } from "react-icons/fi";
import { useIsMobile } from "@/hooks/use-mobile";

export default function Header() {
  const [location] = useLocation();
  const isMobile = useIsMobile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userInfo, setUserInfo] = useState<any>(null);
  
  useEffect(() => {
    // Get user from session storage
    const storedUserInfo = sessionStorage.getItem("userInfo");
    if (storedUserInfo) {
      try {
        const parsedUserInfo = JSON.parse(storedUserInfo);
        setUserInfo(parsedUserInfo);
      } catch (error) {
        console.error("Error parsing user info", error);
      }
    }
  }, [location]); // Re-run when location changes to update header after login/logout
  
  return (
    <header className="bg-white shadow-sm">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center">
          <Link href="/">
            <a className="text-xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
              Auto Post
            </a>
          </Link>
        </div>
        
        {isMobile ? (
          <>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
            </Button>
            
            {mobileMenuOpen && (
              <div className="absolute top-16 right-0 left-0 bg-white shadow-md z-50 py-4">
                <nav className="container mx-auto px-4 flex flex-col space-y-4">
                  <Link href="/">
                    <a className={`px-2 py-1 rounded text-sm ${location === "/" ? "font-medium" : ""}`}>
                      Home
                    </a>
                  </Link>
                  {userInfo ? (
                    <>
                      <Link href="/profile">
                        <a className={`px-2 py-1 rounded text-sm ${location === "/profile" ? "font-medium" : ""}`}>
                          My Profile
                        </a>
                      </Link>
                      <Link href="/post-preview">
                        <a className={`px-2 py-1 rounded text-sm ${location === "/post-preview" ? "font-medium" : ""}`}>
                          My Posts
                        </a>
                      </Link>
                      <Link href="/ai-assistant">
                        <a className={`px-2 py-1 rounded text-sm ${location === "/ai-assistant" ? "font-medium" : ""}`}>
                          AI Assistant
                        </a>
                      </Link>
                    </>
                  ) : (
                    <Link href="/auth">
                      <a className={`px-2 py-1 rounded text-sm ${location === "/auth" ? "font-medium" : ""}`}>
                        Login / Signup
                      </a>
                    </Link>
                  )}
                </nav>
              </div>
            )}
          </>
        ) : (
          <nav className="flex items-center space-x-6">
            <Link href="/">
              <a className={`px-2 py-1 rounded hover:bg-gray-100 text-sm ${location === "/" ? "font-medium" : ""}`}>
                Home
              </a>
            </Link>
            {userInfo ? (
              <>
                <Link href="/post-preview">
                  <a className={`px-2 py-1 rounded hover:bg-gray-100 text-sm ${location === "/post-preview" ? "font-medium" : ""}`}>
                    My Posts
                  </a>
                </Link>
                <Link href="/ai-assistant">
                  <a className={`px-2 py-1 rounded hover:bg-gray-100 text-sm ${location === "/ai-assistant" ? "font-medium" : ""}`}>
                    AI Assistant
                  </a>
                </Link>
                <Link href="/profile">
                  <a className="flex items-center space-x-2 group">
                    <Avatar className="w-8 h-8 transition-transform group-hover:scale-110">
                      {userInfo.profilePicture ? (
                        <AvatarImage 
                          src={userInfo.profilePicture}
                          alt={userInfo.username || "User"} 
                        />
                      ) : (
                        <AvatarFallback className="bg-gradient-to-r from-pink-500 to-purple-500 text-white">
                          {userInfo.username ? userInfo.username.charAt(0).toUpperCase() : "U"}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <span className="text-sm font-medium group-hover:text-pink-600">
                      {userInfo.username || "Profile"}
                    </span>
                  </a>
                </Link>
              </>
            ) : (
              <Link href="/auth">
                <a className="px-2 py-1 rounded hover:bg-gray-100 text-sm">
                  Login / Signup
                </a>
              </Link>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
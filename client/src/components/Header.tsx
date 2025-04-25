import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { FiMenu, FiX } from "react-icons/fi";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/context/AuthContext";

export default function Header() {
  const [location] = useLocation();
  const isMobile = useIsMobile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const navLinks = [
    ...(isAuthenticated ? [
      { href: "/post-preview", label: "My Posts" },
      { href: "/ai-assistant", label: "AI Assistant" },
    ] : []),
    ...(isAuthenticated ? [
      { href: "/profile", label: "My Profile" },
    ] : []),
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center justify-between">
        <Link href={isAuthenticated ? "/post-preview" : "/"}> 
          <a className="font-bold text-lg">AutoPo</a>
        </Link>

        {isMobile ? (
          <>
            <Button variant="ghost" size="icon" onClick={toggleMobileMenu}>
              {mobileMenuOpen ? <FiX /> : <FiMenu />}
            </Button>
            
            {mobileMenuOpen && (
              <div className="absolute top-16 right-0 left-0 bg-white shadow-md z-50 py-4">
                <nav className="container mx-auto px-4 flex flex-col space-y-4">
                  {navLinks.map((link) => (
                    <Link key={link.href} href={link.href}>
                      <a className={`px-2 py-1 rounded text-sm ${location === link.href ? "font-medium" : ""}`}>
                        {link.label}
                      </a>
                    </Link>
                  ))}
                  {isAuthenticated ? (
                    <Link href="/profile">
                      <a className={`px-2 py-1 rounded text-sm ${location === "/profile" ? "font-medium" : ""}`}>
                        {user?.username || "Profile"}
                      </a>
                    </Link>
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
          <nav className="flex items-center space-x-4">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <a className={`px-2 py-1 rounded hover:bg-gray-100 text-sm ${location === link.href ? "font-medium" : ""}`}>
                  {link.label}
                </a>
              </Link>
            ))}
            
            {isAuthenticated ? (
              <Link href="/profile">
                <a>
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>
                      {user?.username ? user.username.charAt(0).toUpperCase() : "P"}
                    </AvatarFallback>
                  </Avatar>
                </a>
              </Link>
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
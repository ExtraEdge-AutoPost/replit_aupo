import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { Menu, X, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [, setLocation] = useLocation();

  // Get authentication status
  const { data: authData } = useQuery({
    queryKey: ['auth-status'],
    queryFn: async () => {
      const response = await fetch('/api/auth/status');
      return response.json();
    }
  });

  const isAuthenticated = authData?.authenticated;
  const user = authData?.user;

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 100);
    };

    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const closeMenu = () => {
    setIsOpen(false);
  };

  const navLinks = [
    { href: "#features", label: "Features" },
    { href: "#how", label: "How It Works" },
    { href: "#examples", label: "Examples" },
    { href: "#contact", label: "Contact" },
  ];
  
  const handleLogin = () => {
    window.location.href = '/auth/google';
  };
  
  const handleLogout = () => {
    window.location.href = '/auth/logout';
  };

  return (
    <header
      className={`fixed w-full z-50 transition-all duration-300 ease-in-out ${
        scrolled
          ? "bg-white/80 backdrop-blur-xl shadow-sm"
          : "bg-transparent"
      }`}
    >
      <nav className="px-6 md:px-12 py-6 flex justify-between items-center max-w-7xl mx-auto">
        <Link href="/">
          <div className="text-2xl font-semibold flex items-center">
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent"
            >
              InstaAuto
            </motion.span>
          </div>
        </Link>

        <div className="hidden md:flex space-x-10 text-sm">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative hover:text-primary transition-colors duration-200 after:content-[''] after:absolute after:bottom-[-4px] after:left-0 after:w-0 after:h-[1px] after:bg-current after:transition-all after:duration-300 hover:after:w-full"
              onClick={(e) => {
                e.preventDefault();
                const element = document.querySelector(link.href);
                if (element) {
                  element.scrollIntoView({ behavior: "smooth" });
                }
              }}
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="hidden md:flex items-center space-x-4">
          {isAuthenticated ? (
            <div className="flex items-center space-x-3">
              <span className="text-sm">{user?.fullName || "User"}</span>
              <Button 
                size="sm" 
                variant="outline"
                onClick={handleLogout}
              >
                Logout
              </Button>
            </div>
          ) : (
            <Button 
              size="sm" 
              variant="outline" 
              className="mr-2"
              onClick={handleLogin}
            >
              <User className="h-4 w-4 mr-2" /> Login
            </Button>
          )}

          <Button
            asChild
            className="rounded-full bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:opacity-90 hover:scale-105 transition-all duration-200"
          >
            <a
              href="#pricing"
              onClick={(e) => {
                e.preventDefault();
                const element = document.querySelector("#pricing");
                if (element) {
                  element.scrollIntoView({ behavior: "smooth" });
                }
              }}
            >
              Try Free
            </a>
          </Button>
        </div>

        <button
          className="md:hidden text-foreground"
          onClick={toggleMenu}
          aria-label="Toggle menu"
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {/* Mobile menu */}
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.2 }}
          className="px-6 py-4 bg-white md:hidden"
        >
          <div className="flex flex-col space-y-4">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="py-2 hover:text-primary transition-colors duration-200"
                onClick={(e) => {
                  e.preventDefault();
                  const element = document.querySelector(link.href);
                  if (element) {
                    element.scrollIntoView({ behavior: "smooth" });
                    closeMenu();
                  }
                }}
              >
                {link.label}
              </a>
            ))}
            
            {isAuthenticated ? (
              <div className="py-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{user?.fullName || "User"}</span>
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => {
                      handleLogout();
                      closeMenu();
                    }}
                  >
                    Logout
                  </Button>
                </div>
              </div>
            ) : (
              <Button 
                variant="outline" 
                className="w-full mb-2 justify-start"
                onClick={() => {
                  handleLogin();
                  closeMenu();
                }}
              >
                <User className="h-4 w-4 mr-2" /> Login with Google
              </Button>
            )}
            
            <Button
              asChild
              className="w-full rounded-full bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:opacity-90"
            >
              <a
                href="#pricing"
                onClick={(e) => {
                  e.preventDefault();
                  const element = document.querySelector("#pricing");
                  if (element) {
                    element.scrollIntoView({ behavior: "smooth" });
                    closeMenu();
                  }
                }}
              >
                Try Free
              </a>
            </Button>
          </div>
        </motion.div>
      )}
    </header>
  );
};

export default Navbar;

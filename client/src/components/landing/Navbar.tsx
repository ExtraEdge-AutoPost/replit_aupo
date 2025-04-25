import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { Menu, X, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();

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

  const handleNavigate = (path: string) => {
    setLocation(path);
    if (isOpen) closeMenu();
  };

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled || isOpen ? "bg-white shadow-md" : "bg-transparent"}`}>
      <div className="container mx-auto px-6 py-4 flex justify-between items-center">
        <Link href="/">
          <motion.div 
            whileHover={{ scale: 1.05 }}
            className="text-2xl font-bold bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent cursor-pointer">
            Auto Post
          </motion.div>
        </Link>

        <div className="hidden md:flex space-x-8">
          {navLinks.map((link) => (
            <motion.a
              key={link.href}
              href={link.href}
              onClick={(e) => { e.preventDefault(); document.querySelector(link.href)?.scrollIntoView({ behavior: 'smooth' }); }}
              whileHover={{ scale: 1.1, color: "#ec4899" }}
              className={`text-sm ${scrolled || isOpen ? 'text-gray-800' : 'text-white'} hover:text-pink-500 font-medium cursor-pointer`}
            >
              {link.label}
            </motion.a>
          ))}
        </div>

        <div className="hidden md:flex items-center space-x-4">
          {isAuthenticated ? (
            <Button onClick={() => handleNavigate('/post-preview')} variant="default" size="sm">
              Go to App
            </Button>
          ) : (
            <>
              <Button onClick={() => handleNavigate('/auth')} variant="outline" size="sm" className={scrolled || isOpen ? "" : "border-white text-white hover:bg-white hover:text-gray-800"}>
                Login
              </Button>
              <Button onClick={() => handleNavigate('/auth')} variant="default" size="sm">
                Sign Up
              </Button>
            </>
          )}
        </div>

        <div className="md:hidden">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={toggleMenu}
            className={`focus:outline-none ${scrolled || isOpen ? 'text-gray-800' : 'text-white'}`}
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </motion.button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: isOpen ? 1 : 0, height: isOpen ? "auto" : 0 }}
        transition={{ duration: 0.3 }}
        className="md:hidden bg-white shadow-lg overflow-hidden"
      >
        <div className="px-6 py-4 flex flex-col space-y-4">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => { e.preventDefault(); document.querySelector(link.href)?.scrollIntoView({ behavior: 'smooth' }); closeMenu(); }}
              className="text-gray-800 hover:text-pink-500"
            >
              {link.label}
            </a>
          ))}
          <hr />
          {isAuthenticated ? (
            <Button onClick={() => handleNavigate('/post-preview')} className="w-full" variant="default">
              Go to App
            </Button>
          ) : (
            <>
              <Button onClick={() => handleNavigate('/auth')} className="w-full" variant="outline">
                Login
              </Button>
              <Button onClick={() => handleNavigate('/auth')} className="w-full" variant="default">
                Sign Up
              </Button>
            </>
          )}
        </div>
      </motion.div>
    </motion.nav>
  );
};

export default Navbar;

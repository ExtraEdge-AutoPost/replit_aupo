import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { Menu, X, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../common/LanguageSwitcher";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [setLocation] = useLocation();
  const [userInfo, setUserInfo] = useState<any>(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 100);
    };

    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Effect to get user info from session storage
  useEffect(() => {
    const storedUserInfo = sessionStorage.getItem("userInfo");
    if (storedUserInfo) {
      try {
        const parsedUserInfo = JSON.parse(storedUserInfo);
        setUserInfo(parsedUserInfo);
      } catch (error) {
        console.error("Error parsing user info", error);
      }
    }
  }, []);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const closeMenu = () => {
    setIsOpen(false);
  };

  const { t } = useTranslation("navbar");
  const navLinks = [
    { href: "#features", label: t("features") },
    { href: "#how", label: t("howItWorks") },
    { href: "#examples", label: t("examples") },
    { href: "#contact", label: t("contact") },
  ];

  return (
    <header
      className={`fixed w-full z-50 transition-all duration-300 ease-in-out ${
        scrolled ? "bg-white/80 backdrop-blur-xl shadow-sm" : "bg-transparent"
      }`}
    >
      <nav className="px-6 md:px-12 py-6 flex justify-between items-center max-w-7xl mx-auto">
        <Link href={userInfo ? "/post-preview" : "/"}>
          <div className="text-2xl font-semibold flex items-center">
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent"
            >
              Auto Post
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
        <LanguageSwitcher />

        <div className="hidden md:flex items-center space-x-4">
          {userInfo ? (
            <Link href="/post-preview">
              <div className="flex items-center space-x-2 group cursor-pointer">
                <div className="w-8 h-8 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center transition-transform group-hover:scale-110">
                  {userInfo.profilePicture ? (
                    <img
                      src={userInfo.profilePicture}
                      alt={userInfo.username || "User"}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <div className="text-white font-semibold text-sm">
                      {userInfo.username
                        ? userInfo.username.charAt(0).toUpperCase()
                        : "U"}
                    </div>
                  )}
                </div>

                <span className="text-sm font-medium group-hover:text-pink-600">
                  {userInfo.username || "My Profile"}
                </span>
              </div>
            </Link>
          ) : (
            <Button
              asChild
              className="rounded-full bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:opacity-90 hover:scale-105 transition-all duration-200"
            >
              <Link href="/auth">{t("tryBtn")}</Link>
            </Button>
          )}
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
            <div className="py-2">
              {userInfo ? (
                <Link href="/post-preview">
                  <div
                    className="py-2 flex items-center space-x-2 hover:text-primary transition-colors duration-200"
                    onClick={closeMenu}
                  >
                    <div className="w-6 h-6 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center">
                      {userInfo.profilePicture ? (
                        <img
                          src={userInfo.profilePicture}
                          alt={userInfo.username || "User"}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <div className="text-white font-semibold text-xs">
                          {userInfo.username
                            ? userInfo.username.charAt(0).toUpperCase()
                            : "U"}
                        </div>
                      )}
                    </div>
                    <span>My Profile</span>
                  </div>
                </Link>
              ) : (
                <Button
                  asChild
                  className="w-full rounded-full bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:opacity-90"
                >
                  <Link href="/auth" onClick={closeMenu}>
                    {t("loginSignUp")}
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </header>
  );
};

export default Navbar;

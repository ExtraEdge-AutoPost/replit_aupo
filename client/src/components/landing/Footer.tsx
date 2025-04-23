import { Link } from "wouter";
import { motion } from "framer-motion";
import { Twitter, Instagram, Facebook } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../common/LanguageSwitcher";

const Footer = () => {
  const { t } = useTranslation();
  
  const footerLinks = [
    {
      title: t("footer.solutions"),
      links: [
        { name: t("footer.benefits"), href: "#features" },
        { name: t("footer.plan"), href: "#pricing" },
        { name: t("footer.stories"), href: "#examples" },
      ],
    },
    {
      title: t("footer.community"),
      links: [
        { name: t("footer.network"), href: "#" },
        { name: t("footer.wellness"), href: "#" },
        { name: t("footer.balance"), href: "#" },
      ],
    },
    {
      title: t("footer.resources"),
      links: [
        { name: t("footer.calendar"), href: "#" },
        { name: t("footer.prevention"), href: "#" },
        { name: t("footer.growth"), href: "#" },
      ],
    },
    {
      title: t("footer.trust"),
      links: [
        { name: t("footer.privacy"), href: "#" },
        { name: t("footer.terms"), href: "#" },
        { name: t("footer.data"), href: "#" },
      ],
    },
  ];

  const socialLinks = [
    {
      name: "Instagram",
      icon: <Instagram className="h-6 w-6" />,
      href: "#",
    },
    {
      name: "Twitter",
      icon: <Twitter className="h-6 w-6" />,
      href: "#",
    },
    {
      name: "Facebook",
      icon: <Facebook className="h-6 w-6" />,
      href: "#",
    },
  ];

  return (
    <footer className="py-12 px-6 md:px-12 bg-black text-white">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          {footerLinks.map((group, groupIndex) => (
            <div key={groupIndex}>
              <h4 className="text-lg font-medium mb-4">{group.title}</h4>
              <ul className="space-y-2">
                {group.links.map((link, linkIndex) => (
                  <li key={linkIndex}>
                    <a
                      href={link.href}
                      className="text-gray-400 hover:text-white transition-colors"
                    >
                      {link.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center">
          <div className="mb-4 md:mb-0">
            <Link href="/">
              <div className="text-2xl font-semibold flex items-center">
                <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
                  Auto Post
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center space-x-6">
            <LanguageSwitcher />
            {socialLinks.map((link, index) => (
              <a
                key={index}
                href={link.href}
                className="text-gray-400 hover:text-white transition-colors"
                aria-label={link.name}
              >
                {link.icon}
              </a>
            ))}
          </div>

          <p className="text-gray-400 text-sm mt-4 md:mt-0">
            &copy; {new Date().getFullYear()} {t("footer.copyright")}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

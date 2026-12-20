"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { HiOutlineMenuAlt3 } from "react-icons/hi"; // For hamburger icon
import { AiOutlineClose } from "react-icons/ai"; // For close icon
import { useCms } from "@/components/cms";
import { SiteLink } from "@/components/links";
import { PrimaryButton, LanguageToggleButton } from "@/components/elements/Buttons";
import Picture from "@/components/Picture";

const Navigation = () => {
  const { nav, settings } = useCms();
  const [isOpen, setIsOpen] = useState(false);
  const links = nav.header;

  return (
    <nav className={`shadow-md w-screen overflow-hidden`}>
      <div className="navcard 2xl:px-56 xl:px-36 px-5 w-full h-16 lg:h-auto  bg-[#f9fefca9] backdrop-blur-[20px] py-4 lg:flex items-center justify-between shadow-sm fixed top-0 left-0 z-50">
        {/* Logo */}
        <div className="flex flex-row justify-between z-50 -mt-3">
          <div className="flex items-center cursor-pointer w-auto">
            <Picture image={settings.logo} alt={settings.siteName} width={56} preload className="w-14 h-auto" />
          </div>

          {/* Hamburger Icon */}
          <div className="lg:hidden flex flex-row justify-between w-auto z-50">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className={`text-2xl focus:outline-none transform transition-transform duration-300 ${
                isOpen ? "-rotate-180" : "rotate-0"
              }`}
              aria-label={isOpen ? "Close menu" : "Open menu"}
              aria-expanded={isOpen}
            >
              {isOpen ? <AiOutlineClose /> : <HiOutlineMenuAlt3 />}
            </button>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <ul
          className={`hidden lg:flex ml-28 text-[#606060] text-[16px] font-normal ${
            links.length > 5 ? "space-x-6" : "space-x-12"
          }`}
        >
          {links.map((link, index) => (
            <li key={index}>
              <SiteLink url={link.url} newTab={link.newTab} className="block relative group hover:text-black cursor-pointer">
                {link.label}
                <span className="absolute left-0 bottom-0 w-0 h-[2px] bg-gradient-to-r from-[#159D72] to-[#07958F] transition-all duration-300 group-hover:w-full"></span>
              </SiteLink>
            </li>
          ))}
        </ul>

        {/* Desktop Button */}
        <div className="hidden lg:flex  justify-center  gap-1 -mr-10">
          <div className="lg:block mr-5">
            <PrimaryButton TextContent={settings.headerPortalButton} />
          </div>
          <LanguageToggleButton />
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ y: "-100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "-100%", opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed lg:hidden top-0 left-0 w-screen bg-[#f9fefc77] backdrop-blur-[20px] shadow-lg z-40 pt-0 "
          >
            <div className="flex items-center mb-6 px-6">
              <Picture image={settings.logo} width={40} className="w-10 h-10" />
            </div>
            <ul className="flex flex-col items-start p-6 space-y-5 ">
              {links.map((link, index) => (
                <li key={index}>
                  <SiteLink
                    url={link.url}
                    newTab={link.newTab}
                    onFollow={() => setIsOpen(false)}
                    className="block text-[14px] text-gray-600 pl-2 hover:text-teal-600"
                  >
                    {link.label}
                  </SiteLink>
                </li>
              ))}
              <li>
                <button
                  className="w-full bg-gradient-to-r from-primary1 to-primary2 text-white px-4 py-2 rounded-lg hover:bg-teal-700"
                  onClick={() => window.open(settings.portalUrl, "_blank")}
                >
                  {settings.headerPortalButton}
                </button>
                <div className="flex justify-start items-center py-3 px-0">
                  <LanguageToggleButton />
                </div>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navigation;

"use client";

import { useState } from "react";
import { IoArrowForward } from "react-icons/io5";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { useCms } from "@/components/cms";
import { post } from "@/lib/api";
import { scrollToSection, SiteLink } from "@/components/links";
import Picture from "@/components/Picture";

const Footer = ({ content }) => {
  const { settings, nav } = useCms();
  const [email, setEmail] = useState("");

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter a valid email address.");
      return;
    }
    try {
      await post("/api/newsletter", { email });
      toast.success(content.newsletterSuccess);
      setEmail("");
    } catch (error) {
      toast.error(error.status === 400 ? error.message : content.newsletterError);
    }
  };

  return (
    <div
      className={`relative flex flex-col w-full items-center justify-center overflow-hidden`}
    >

      <div className="flex items-center justify-center -mb-5 lg:mb-0 ">
        <motion.div
          className="flex flex-col items-center justify-between px-6 py-12 lg:px-60 md:flex-row md:py-4 ease-linear"
          initial={{ opacity: 0, y: 100 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0 }}
          viewport={{ once: true, amount: 0.3 }}
        >
          {/* Text Section */}
          <div className="max-w-lg mb-8 md:text-left md:mb-0 w-auto md:w-2/6">
            <h2 className="font-reddit mb-4 text-3xl font-medium lg:font-semibold text-gray-[#606060] px-1 md:text-left sm:text-left  lg:text-left text-center md:font-semibold md:text-[30px] lg:text-3xl">
              {content.heading}
            </h2>
            <p className="mb-6 font-poppins  text-primarytext3 text-[14px] lg:text-l md:text-left text-center lg:text-left">
              {content.text}
            </p>
            {/* Buttons */}
            <div className="flex flex-col w-full lg:flex-row gap-2 lg:gap-5">
              <div className="flex items-center justify-center">
                <button
                  className="flex flex-row items-center justify-center text-primarytextwhite bg-gradient-to-r from-primary1 to-primary2  hover:scale-[1.02] rounded-[8px] lg:h-[48px] lg:w-[228px] h-[42px] w-[92vw] hover:text-white transition-all duration-200"
                  onClick={() =>
                    window.open(settings.portalUrl, "_blank")
                  }
                >
                  {content.portalButton}
                  <IoArrowForward className="ml-2 w-6 h-6 mb-[0.5]" />
                </button>
              </div>
              <div className="flex items-center justify-center">
                <button
                  className="text-primary1 border-2 bg-white border-primary1  hover:scale-[1.02] rounded-[8px] lg:h-[48px] lg:w-[156px] h-[42px] w-[92vw] hover:text-primaryHover2 transition-all duration-200"
                  onClick={() => scrollToSection("locations")}
                >
                  {content.timetableButton}
                </button>
              </div>
            </div>
          </div>

          {/* Image Section */}
          <div className="flex justify-center w-full md:w-1/2">
            <Picture image={content.image} sizes="(min-width: 1024px) 480px, 90vw" className="rounded-lg shadow-lg" />
          </div>
        </motion.div>
      </div>

      <div className="flex w-full  items-center justify-between border-t-[1px] mt-5">
        <footer className=" px-4 pt-16 pb-6  sm:px-6 md:px-12 lg:px-60 font-poppins w-screen">
          {/* Grid Layout */}
          <div className="flex flex-col lg:flex-row justify-center items-center lg:justify-between  lg:w-full">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 lg:gap-20 md:gap-12 w-full lg:w-auto mt-5 md:mt-0 lg:mt-0 md:justify-items-center">
              {/* Navigation Section */}
              <div className="text-center lg:-mt-5 lg:text-left md:text-center">
                <h3 className="mb-2 font-[00] text-primary3">
                  {content.navigationHeading}
                </h3>
                <ul className="space-y-2 pt-1 lg:pt-3 text-primarytext3 text-[13px] lg:text-[14px] font-thin">
                  {nav.footer.map((link, index) => (
                    <li key={index}>
                      <SiteLink
                        url={link.url}
                        newTab={link.newTab}
                        className="relative hover:text-primary3 group cursor-pointer"
                      >
                        {link.label}
                        <span className="absolute left-0 bottom-0 w-0 h-0.5 bg-primary3 transition-all duration-300 group-hover:w-full"></span>
                      </SiteLink>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Socials Section */}
              <div className="text-center lg:-mt-5 lg:text-left md:text-center">
                <h3 className="mb-2 font-[400] text-primary3">
                  {content.socialsHeading}
                </h3>
                <ul className="space-y-2 pt-1 lg:pt-3 text-primarytext3 text-[13px] lg:text-[14px] font-thin">
                  {settings.socials.map((link, index) => (
                    <li key={index}>
                      <SiteLink
                        url={link.url}
                        newTab={true}
                        className="relative hover:text-primary3 group cursor-pointer"
                      >
                        {link.label}
                        <span className="absolute left-0 bottom-0 w-0 h-0.5 bg-primary3 transition-all duration-300 group-hover:w-full"></span>
                      </SiteLink>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Features Section */}
              <div className="text-center col-span-2 md:col-span-1 lg:col-span-1 lg:-mt-5 mb-2 lg:text-left md:text-center mt-6 md:mt-0">
                <h3 className="mb-2 font-[400] text-primary3">
                  {content.featuresHeading}
                </h3>
                <ul className="space-y-2 pt-1 lg:pt-3 text-primarytext3 text-[13px] lg:text-[14px] font-thin">
                  {nav.features.map((link, index) => (
                    <li key={index}>
                      <SiteLink
                        url={link.url}
                        newTab={link.newTab}
                        className="relative hover:text-primary3 group cursor-pointer"
                      >
                        {link.label}
                        <span className="absolute left-0 bottom-0 w-0 h-0.5 bg-primary3 transition-all duration-300 group-hover:w-full"></span>
                      </SiteLink>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Newsletter Section */}
            <div className="order-first md:w-full md:mt-10 lg:mt-0 text-center md:text-left md:order-none lg:w-2/6 mb-5 z-40">
              <div className="w-full px-7 sm:px-0 text-primarytext3 mb-4 font-thin">
                {content.newsletter}
              </div>
              <div className="flex flex-col items-center space-y-4 sm:flex-row sm:space-y-0 sm:space-x-4 px-10 lg:px-0 lg:pr-5">
                <input
                  type="email"
                  placeholder={content.newsletterPlaceholder}
                  aria-label={content.newsletterPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 w-[92vw] lg:w-full px-4 lg:px-2 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primaryHover1"
                />
                <div className="flex items-center justify-center ">
                  <button
                    className="text-primarytextwhite bg-gradient-to-r from-primary1 to-primary2  hover:scale-[1.02] rounded-[6px] h-[40px] w-[92vw] md:w-[170px] lg:w-auto lg:px-2 hover:text-white font-normal transition-all duration-200"
                    onClick={handleNewsletterSubmit}
                  >
                    {content.newsletterButton}
                  </button>
                </div>
              </div>
            </div>
          </div>
          {/* Divider */}
          <div className="my-6 border-t border-gray-200"></div>

          {/* Footer Bottom */}
          <div className="flex flex-col items-center justify-between space-y-4 text-primarytext3 md:space-y-0 md:flex-row">
            {/* Logo */}
            <div className="flex items-center space-x-2">
              <Picture image={settings.footerLogo} alt={settings.siteName} width={192} className="w-48 h-auto" />
            </div>
            {/* Copyright */}
            <p className=" text-[13px] lg:text-sm text-center md:text-left text-[#008661] sm:text-base">
              {settings.copyright}{" "}
              {settings.creditName && (
                <a href={settings.creditUrl || undefined} rel="noopener noreferrer">
                  {settings.creditName}
                </a>
              )}
              {settings.copyrightEnd}
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default Footer;

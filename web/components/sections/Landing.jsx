"use client";

import { motion } from "framer-motion";
import { useCms } from "@/components/cms";
import { PrimaryButton, SecondaryButton } from "@/components/elements/Buttons";
import Picture from "@/components/Picture";

const Landing = ({ content }) => {
  const { language } = useCms();

  return (
    <div
      className={`2xl:px-52 xl:px-24 px-10 relative max-h-[250vh] h-auto lg:h-screen w-screen flex  mt-0 lg:mt-20 2xl:mt-10 flex-col lg:flex-row  items-center justify-start lg:justify-between gap-10 lg:gap-40 overflow-hidden`}
    >
      <Picture
        image={content.background}
        className="absolute left-0 bottom-0 -z-10 animate-orbit7"
        loading="lazy"
      />
      <motion.div
        className="flex flex-col lg:flex-col justify-start items-start  gap-4 mt-24 lg:mt-0 ease-linear"
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        viewport={{ once: true, amount: 0.3 }}
      >
        <motion.div
          className="text-[13px] xl:text-[15px] 2xl:text-[16px] flex items-center justify-center -mb-4 text-primary1 border-[1.5px] lg:border-2 bg-white border-primary1 rounded-[4px]  lg:rounded-[8px] py-1 w-auto transition-all duration-200 ease-linear px-2"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          viewport={{ once: true, amount: 0.3 }}
        >
          {content.conducting}
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          viewport={{ once: true, amount: 0.3 }}
        >
          <h1 className="lg:w-[350px] text-[35px] xl:text-[52px] mt-2 lg:mt-0 2xl:text-[64px] font-semibold leading-tight ease-linear ">
            {content.title}
          </h1>
        </motion.div>

        <motion.p
          className="w-auto lg:w-[650px] flex-wrap text-[15px] xl:text-[16px] 2xl:text-[17px] font-thin mb-6 mt-5 ease-linear"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.8 }}
          viewport={{ once: true, amount: 0.3 }}
        >
          {content.description}
        </motion.p>

        <motion.div
          className="flex flex-col items-start lg:flex-row gap-3 lg:gap-5 t-10"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1 }}
          viewport={{ once: true, amount: 0.3 }}
        >
          <PrimaryButton TextContent={content.portalButton} />
          <SecondaryButton
            TextContent={content.timetableButton}
            section="locations"
          />
        </motion.div>
      </motion.div>
      <motion.div
        className="relative h-[450px] lg:h-auto flex flex-col gap-5 items-center justify-center mt-16 lg:mt-[20vh] w-[300px] lg:w-[450px]"
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        viewport={{ once: true, amount: 0.3 }}
      >
        <Picture
          image={content.portrait}
          alt={content.title}
          width={460}
          preload
          className="absolute bottom-0 z-20 mb-[6px] lg:mb-[10px] ml-5  lg:ml-12 object-cover"
        />
        <Picture
          image={content.shape}
          className="absolute z-10 -ml-20 -top-32"
          loading="lazy"
        />
        <Picture
          image={content.cardImage}
          sizes="(min-width: 1024px) 421px, 280px"
          preload
          className=" z-10 h-[45vh] lg:h-[60vh] w-[280px] lg:w-[421px]"
        />

        {/* Glass Effect Cards */}
        <motion.div
          className="absolute z-30 flex flex-col lg:-top-10 lg:-left-15 -top-10 -left-5 justify-center  text-primary1 items-center rounded-[8px] 
          md:w-[180px] w-[120px]  h-fit p-2
           bg-[#FFFFFF99] backdrop-blur-[30px] shadow-[0px_4px_34.6px_0px_#0000001A] animate-orbit text-center"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 0.7 }}
          viewport={{ once: true, amount: 0.3 }}
        >
          <p
            className={`text-[28px] xl:text-[36px] 2xl:text-[30px] ${
              language === "si" ? "font-reddit" : ""
            } `}
          >
            {content.experienceNumber}
          </p>
          <p className="text-[14px] xl:text-[16px] 2xl:text-[16px] font-thin mb-2">
            {content.experience}
          </p>
        </motion.div>
        <motion.div
          className="absolute z-30 flex flex-row items-center justify-center bottom-4 lg:bottom-10 -left-10 lg:-left-28 text-primary1  rounded-[8px] w-[300px] h-[70px] lg:w-[400px]  bg-[#FFFFFF99] backdrop-blur-[30px] shadow-[0px_4px_34.6px_0px_#0000001A] animate-orbit2"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.0 }}
          viewport={{ once: true, amount: 0.3 }}
        >
          <p
            className={`text-[28px] xl:text-[36px] p-2 2xl:text-[40px] ${
              language === "si" ? "font-reddit" : ""
            }`}
          >
            {content.institutesNumber}
          </p>
          <div className="h-[70%] w-[1.5px] bg-primaryHover1 mx-4"></div>
          <div className="flex flex-col items-center justify-center text-center text-primary1 p-2 w-[350px]">
            <p className="text-[14px] xl:text-[16px] 2xl:text-[18px] font-semibold">
              {content.institutes}
            </p>
            <p className="text-[13px] w-full lg:w-auto xl:text-[15px] 2xl:text-[16px] font-thin">
              {content.institutesDescription}
            </p>
          </div>
        </motion.div>

        <motion.div
          className="absolute z-30 flex flex-col justify-center items-center text-primary1 -right-10 -lg:right-14 top-58 lg:top-38 rounded-[8px] w-[160px] h-[50px] lg:w-[190px] lg:h-[68px] bg-[#FFFFFF99] backdrop-blur-[30px] shadow-[0px_4px_34.6px_0px_#0000001A] animate-orbit3"
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 1.1 }}
          viewport={{ once: true, amount: 0.3 }}
        >
          <p className="text-[13px] w-[80%] lg:w-auto xl:text-[15px] 2xl:text-[16px] text-center font-thin ">
            {content.startJourney}
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Landing;

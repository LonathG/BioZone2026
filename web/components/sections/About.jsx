"use client";

import { motion } from "framer-motion";
import { useCms } from "@/components/cms";
import BackgroundGradientAnimation from "@/components/elements/BackgroundGradientAnimation";

const About = ({ content }) => {
  const { language } = useCms();

  return (
    <div className="flex flex-col min-h-screen ">
      {language === "si" ? (
        <>
          {/* Sinhala Content */}
          <div className="relative flex flex-col justify-center w-full min-h-full items-center z-20 ">
            <BackgroundGradientAnimation
              className={"-translate-y-[0%] lg:translate-y-[-10%]"}
            />
            <div className="hidden  lg:flex flex-col justify-start items-center lg:h-[70vh] w-full md:w-[1000px] gap-5 z-50 px-4 md:px-0">
              <p className=" text-green-600 font-reddit uppercase text-sm font-semibold mb-10">
                {content.topic}
              </p>

              <motion.div
                className="flex flex-col md:flex-row  justify-start items-start gap-10 "
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                viewport={{ once: true, amount: 0.3 }}
              >
                {/*  Row - total Column */}
                <p className="text-5xl text-start md:text-[80px] lg:text-[120px] font-serif text-gray-700 leading-none">
                  {content.title3}
                </p>
              </motion.div>

              <motion.div
                className="flex flex-col md:flex-row text-justify items-center gap-20  w-full"
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.6 }}
                viewport={{ once: true, amount: 0.3 }}
              >
                {/*  Row - total Column */}
                <p
                  className="text-gray-900 text-justify text-base md:text-lg lg:text-xl max-w-full md:max-w-[500px] lg:w-full animate-orbit6 gap-20 font-thin"
                >
                  {content.description3}
                </p>
                <p className="text-5xl md:text-[80px] w-full text-center lg:text-[120px] font-serif text-gray-700 leading-none">
                  {content.title2}
                </p>
              </motion.div>
              <motion.div
                className="flex flex-col md:flex-row justify-between items-center w-full gap-10"
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.9 }}
                viewport={{ once: true, amount: 0.3 }}
              >
                {/*  Row - total Column */}
                <p className="text-5xl md:text-[80px] lg:text-[120px] w-full flex justify-center font-serif text-gray-700 leading-none ">
                  {content.title4}
                </p>
                <p
                  className="text-gray-900 text-base md:text-lg lg:text-xl max-w-full md:max-w-[500px] lg:max-w-full animate-orbit4 delay-[400ms] gap-20 font-thin "
                >
                  {content.description1}
                </p>
              </motion.div>
              <motion.div
                className="flex flex-col md:flex-row justify-between items-center gap-10 w-full"
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true, amount: 0.3 }}
              >
                {/*  Row - total Column */}

                <p
                  className="text-gray-900 text-base md:text-lg lg:text-xl max-w-full md:max-w-[500px] lg:max-w-full animate-orbit7 delay-[200ms] font-thin"
                >
                  {content.description5}
                </p>
                <h2 className="text-5xl md:text-[80px] lg:text-[120px] font-serif text-gray-700 ">
                  {content.title1}
                </h2>
              </motion.div>
              <motion.div
                className="flex flex-col md:flex-row justify-between items-center w-full"
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.9 }}
                viewport={{ once: true, amount: 0.3 }}
              >
                {/* 4th Row - total Column */}
                <p
                  className="text-gray-900 text-center md:text-lg lg:text-xl max-w-full md:max-w-[500px] lg:max-w-full animate-orbit4 delay-[400ms] font-thin"
                >
                  {content.description6}
                </p>
              </motion.div>
            </div>

            <div className="flex lg:hidden flex-col justify-center items-center h-full w-full md:w-[1000px] gap-5 z-50 px-10 md:px-0 pb-10">
              <motion.div
                className="flex flex-col md:flex-row justify-between items-center gap-4 w-full"
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true, amount: 0.3 }}
              >
                <p className="text-green-600 font-reddit uppercase text-sm font-semibold mb-10">
                  {content.topic}
                </p>
                {/* 1st Row - total Column */}
                <p className="text-5xl text-center md:text-[80px] lg:text-[120px] font-serif text-gray-700 leading-none">
                  {content.title3}
                </p>
                <p className="text-5xl md:text-[80px] lg:text-[120px] w-full flex justify-center font-serif text-gray-700 leading-none">
                  {content.title4}
                </p>
                <h2 className="text-5xl md:text-[80px] lg:text-[120px] font-serif text-gray-700 ">
                  {content.title1}
                </h2>

                <div className="flex flex-col md:flex-row justify-between items-center w-full gap-20">
                  <p
                    className="text-gray-900 text-sm font-thin md:text-lg lg:text-xl text-center max-w-full md:max-w-[500px] lg:max-w-full animate-orbit7 delay-[200ms]"
                  >
                    {content.description1}
                  </p>
                  <p
                    className="text-gray-900 text-sm md:text-lg font-thin lg:text-xl text-center max-w-full md:max-w-[500px] lg:max-w-full animate-orbit6"
                  >
                    {content.description5}
                  </p>
                  <p
                    className="text-gray-900  text-sm md:text-lg font-thin lg:text-xl max-w-full text-center md:max-w-[500px] lg:max-w-full animate-orbit4 delay-[400ms]"
                  >
                    {content.description4}
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* English Content */}
          <div className="relative flex flex-col justify-center w-full items-center z-20 ">
            <BackgroundGradientAnimation
              className={"-translate-y-[0%] lg:translate-y-[-10%]"}
            />
            <div className="hidden  lg:flex flex-col justify-start items-center lg:h-[70vh] w-full md:w-[1000px] gap-5 z-50 px-4 md:px-0">
              <p className=" text-green-600 font-reddit uppercase text-sm font-semibold mb-10">
                {content.topic}
              </p>
              <motion.div
                className="flex flex-col md:flex-row justify-between items-center gap-10 w-full"
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true, amount: 0.3 }}
              >
                {/* 1st Row - total Column */}
                <h2 className="text-5xl md:text-[80px] lg:text-[120px] font-serif text-gray-700 ">
                  {content.title1}
                </h2>
                <p
                  className="text-gray-900 text-base md:text-lg lg:text-xl max-w-full md:max-w-[500px] lg:max-w-full animate-orbit7 delay-[200ms] font-thin"
                >
                  {content.description1}
                </p>
              </motion.div>
              <motion.div
                className="flex flex-col md:flex-row justify-between items-center gap-10 w-full"
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                viewport={{ once: true, amount: 0.3 }}
              >
                {/* 2nd Row - total Column */}
                <p
                  className="text-gray-900 text-base md:text-lg lg:text-xl max-w-full md:max-w-[500px] lg:max-w-full animate-orbit6 font-thin"
                >
                  {content.description3}
                </p>
                <p className="text-5xl md:text-[80px] lg:text-[120px] font-serif text-gray-700 leading-none">
                  {content.title2.replace(/ /g, "\u00a0")}
                </p>
              </motion.div>
              <motion.div
                className="flex flex-col md:flex-row justify-between items-center gap-10 w-full"
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.6 }}
                viewport={{ once: true, amount: 0.3 }}
              >
                {/* 3rd Row - total Column */}
                <p className="text-5xl md:text-[80px] lg:text-[120px] font-serif text-gray-700 leading-none">
                  {content.title3}
                </p>
                <p
                  className="text-gray-900 text-base md:text-lg lg:text-xl max-w-full md:max-w-[500px] lg:max-w-full animate-orbit5 font-thin"
                >
                  {content.description5}
                </p>
              </motion.div>
              <motion.div
                className="flex flex-col md:flex-row justify-between items-center w-full"
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.9 }}
                viewport={{ once: true, amount: 0.3 }}
              >
                {/* 4th Row - total Column */}
                <p
                  className="text-gray-900 text-base md:text-lg lg:text-xl max-w-full md:max-w-[500px] lg:max-w-full animate-orbit4 delay-[400ms] font-thin"
                >
                  {content.description6}
                </p>
                <p className="text-5xl md:text-[80px] lg:text-[120px] w-full flex justify-center font-serif text-gray-700 leading-none">
                  {content.title4}
                </p>
              </motion.div>
            </div>

            <div className="flex lg:hidden flex-col justify-center items-center h-full w-full md:w-[1000px] gap-5 z-50 px-10 md:px-0 pb-10">
              <motion.div
                className="flex flex-col md:flex-row justify-between items-center gap-4 w-full"
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true, amount: 0.3 }}
              >
                <p className=" text-green-600 font-reddit uppercase text-sm font-semibold mb-10">
                  {content.topic}
                </p>
                {/* 1st Row - total Column */}
                <h2 className="text-5xl md:text-[80px] lg:text-[120px] font-serif text-gray-700 ">
                  {content.title1}
                </h2>
                <p className="text-5xl md:text-[80px] lg:text-[120px] font-serif text-gray-700 leading-none">
                  {content.title2.replace(/ /g, "\u00a0")}
                </p>
                <p className="text-5xl md:text-[80px] lg:text-[120px] font-serif text-gray-700 leading-none">
                  {content.title3}
                </p>
                <p className="text-5xl md:text-[80px] lg:text-[120px] w-full flex justify-center font-serif text-gray-700 leading-none">
                  {content.title4}
                </p>

                <div className="flex flex-col md:flex-row justify-between items-center gap-20 w-full">
                  <p
                    className="text-gray-900 text-sm font-thin md:text-lg lg:text-xl text-center max-w-full md:max-w-[500px] lg:max-w-full animate-orbit7 delay-[200ms]"
                  >
                    {content.description1}
                  </p>
                  <p
                    className="text-gray-900 text-sm md:text-lg font-thin lg:text-xl text-center max-w-full md:max-w-[500px] lg:max-w-full animate-orbit6"
                  >
                    {content.description5}
                  </p>
                  <p
                    className="text-gray-900  text-sm md:text-lg font-thin lg:text-xl max-w-full text-center md:max-w-[500px] lg:max-w-full animate-orbit4 delay-[400ms]"
                  >
                    {content.description4}
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default About;

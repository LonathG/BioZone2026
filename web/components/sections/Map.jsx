"use client";

import { useState } from "react";
import { VscArrowRight, VscChromeClose } from "react-icons/vsc";
import { motion } from "framer-motion";
import { useCms } from "@/components/cms";
import Picture from "@/components/Picture";

const SINHALA_DAYS = {
  Monday: "සඳුදා",
  Tuesday: "අඟහරුවාදා",
  Wednesday: "බදාදා",
  Thursday: "බ්‍රහස්පතින්දා",
  Friday: "සිකුරාදා",
  Saturday: "සෙනසුරාදා",
  Sunday: "ඉරිදා",
};

const Map = ({ content }) => {
  const { language, locations } = useCms();
  // State to control the visibility of the modal and the selected timetable data
  const [selectedTimetable, setSelectedTimetable] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);


  // Function to open the modal with the timetable details
  const openModal = (institute) => {
    setSelectedTimetable(institute);
    setIsModalOpen(true);
  };

  // Function to close the modal
  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedTimetable(null);
  };

  return (
    <div
      className={`container mx-auto relative min-h-auto px-2 lg:px-32  lg:min-h-full mt-10 lg:mt-0 py-5 pb-10 lg:py-16`}
    >
      <div className="text-center lg:p-5 p-3">
        <div className="flex flex-col items-center justify-center px-5 lg:px-0">
          <motion.div
            className="text-green-600 font-reddit uppercase text-sm font-semibold mb-3"
            initial={{ opacity: 0, y: 100 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true, amount: 0.3 }}
          >
            {content.title}
          </motion.div>
          <motion.div
            className="font-reddit text-[28px] xl:text-[40px] 2xl:text-[48px] text-primarytext mb-2 font-medium w-auto lg:text-nowrap"
            initial={{ opacity: 0, y: 100 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            viewport={{ once: true, amount: 0.3 }}
          >
            {content.subtitle}
          </motion.div>
          <motion.div
            className="text-gray-500 mb-10 font-sans text-[14px] xl:text-[18px] 2xl:text-[18px]"
            initial={{ opacity: 0, y: 100 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            viewport={{ once: true, amount: 0.3 }}
          >
            {content.description}
          </motion.div>
        </div>
      </div>
      <div className="flex justify-center">
        <motion.div
          className="relative grid lg:grid-cols-2 grid-cols-1 gap-8 justify-center"
          initial={{ opacity: 0, y: 100 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          viewport={{ once: true, amount: 0.2 }}
        >
          {locations.map((institute) => (
            <div
              key={institute.id}
              className={`rounded-[16px] overflow-hidden transform transition-all duration-300 hover:scale-105 hover:shadow-2xl cursor-pointer w-[90vw] h-[340px] lg:h-[17vw] lg:w-[28vw] ${
                language === "si" ? "font-poppins" : ""
              }`}
              onClick={() => openModal(institute)}
            >
              <div className="relative w-full h-full bg-gradient-to-br from-primary1 to-primary2">
                <Picture
                  image={institute.image}
                  alt={institute.name}
                  sizes="(min-width: 1024px) 28vw, 90vw"
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
              <div
                className={`absolute bottom-0 w-full h-[110px] p-2 pl-5 mt-2 bg-[#FFFFFF99] backdrop-blur-[10px] flex flex-col gap-1 border-none rounded-b-[16px] ${
                  language === "si" ? "font-reddit" : ""
                }`}
              >
                <h2 className="text-[16px] xl:text-[20px] 2xl:text-[19px] text-[#090909] font-[500]">
                  {institute.name}
                </h2>
                <p className="text-[14px] xl:text-[15px] 2xl:text-[16px] font-normal text-[#606060]">
                  {institute.address}
                </p>
                <button
                  className="text-primary2 hover:text-primaryHover1 text-[14px] xl:text-[15px] 2xl:text-[16px] flex items-center transition-all duration-300 hover:scale-[1.02]"
                >
                  {content.viewTimetable}
                  <VscArrowRight />
                </button>
              </div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Modal for Timetable Details */}
      {isModalOpen && (
        <div
          className={`fixed inset-0  flex items-center justify-center backdrop-blur-[10px] bg-black bg-opacity-10 z-50 ${
            language === "si" ? "font-poppins" : ""
          }`}
        >
          <div className="bg-white lg:w-4/5 lg:h-5/6 w-full h-full  relative rounded-lg">
            <button
              className="absolute  right-1 m-3  w-8 h-8 bg-white border border-solid border-gray-300 flex justify-center items-center rounded-full hover:bg-primaryHover1 hover:text-white z-50"
              onClick={closeModal}
              aria-label="Close"
            >
              <VscChromeClose />
            </button>
            {selectedTimetable.mapUrl ? (
              <iframe
                className="w-full h-full object-cover rounded-lg" // Adjust iframe style
                src={selectedTimetable.mapUrl}
                width="600"
                title="Map"
              />
            ) : (
              <div
                className="w-full h-full rounded-lg bg-gradient-to-br from-primary1 to-primary2 bg-cover bg-center"
                style={{ backgroundImage: selectedTimetable.image ? `url("${selectedTimetable.image.url}")` : undefined }}
              />
            )}

            <div className="absolute  bg-[#FFFFFF99] backdrop-blur-[5px] lg:p-4 bottom-0 rounded-[16px] w-screen lg:w-5/12 -mb-5 lg:mb-0 2xl:w-5/12  lg:h-fit lg:top-1/2 lg:right-5 transform  pb-5 lg:pb-0 translate-y-* lg:-translate-y-1/2 flex items-center justify-center shadow-lg">
              <div className="relative  overflow-hidden w-full px-4 lg:w-11/12 py-3">
                {/* Location Name and Address */}
                <div
                  className={`text-2xl text-gray-800 mb-2 lg:mb-4 text-center p-2 ${
                    language === "si" ? "font-reddit" : ""
                  }`}
                >
                  <div className="font-medium text-[16px] xl:text-[20px] 2xl:text-[22px]">
                    {selectedTimetable.name}
                  </div>
                  <div>
                    <p className="mb-2 text-gray-600 font-thin text-[14px] xl:text-[16px] 2xl:text-[18px]">
                      {selectedTimetable.address}
                    </p>
                  </div>
                </div>

                {/* Classes List - SCROLLABLE SECTION */}
                <div className="max-h-[40vh] lg:max-h-[50vh] overflow-y-auto pr-2">
                  {selectedTimetable.classes.map((classItem, index) => (
                    <motion.div
                      key={index}
                      className="flex items-center p-2 rounded-lg m-2 bg-white shadow-lg hover:shadow-2xl transition-all duration-300 justify-between pr-5 ease-linear"
                      initial={{ opacity: 0, x: 300 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5, delay: 0.1 * index }}
                      viewport={{ once: true, amount: 0 }}
                    >
                      {/* Class Details */}
                      <div className="bg-gradient-to-r from-primary2 to-primary1 text-white p-3 rounded-lg w-8/12">
                        <div
                          className={`flex justify-between w-full ${
                            language === "si" ? "font-reddit" : ""
                          }`}
                        >
                          <span className="font-medium text-[14px] xl:text-[16px] mt-[3px] 2xl:text-[18px] ">
                            {classItem.category}
                          </span>
                          <span className="font-light text-[14px] xl:text-[16px] mt-1 2xl:text-[18px]">
                            {classItem.year}
                          </span>
                        </div>
                        {classItem.description && (
                          <p className="mt-1 text-xs font-light whitespace-pre-line">{classItem.description}</p>
                        )}
                      </div>
                      {/* Class Time */}
                      <div
                        className={`ml-3 text-right text-gray-700 ${
                          language === "si" ? "font-reddit" : ""
                        }`}
                      >
                        <p className="text-base font-normal">
                          {language === "si" ? SINHALA_DAYS[classItem.day] : classItem.day}
                        </p>
                        {classItem.date && <p className="text-xs text-center">{classItem.date}</p>}
                        <p className="text-xs text-center">{classItem.time}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Footer Note */}
                <div className="text-base font-light text-gray-800 mt-4 text-center">
                  <div>{content.footerNote}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Map;
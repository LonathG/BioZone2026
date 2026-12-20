"use client";

import { useState, useEffect, useRef } from "react";
import { GoArrowRight, GoArrowLeft } from "react-icons/go";
import { motion } from "framer-motion";

export default function Video({ content }) {
  const videos = content.videos.map((v) => v.video).filter(Boolean);
  const [currentIndex, setCurrentIndex] = useState(videos.length > 1 ? 1 : 0);
  const videoRefs = useRef([]);
  // The one in the middle sits at position 1, or 0 when it is alone.
  const middle = videos.length > 1 ? 1 : 0;

  useEffect(() => {
    // Create Intersection Observer
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const index = videoRefs.current.findIndex(
            (el) => el === entry.target
          );
          const position =
            (index - currentIndex + videos.length) % videos.length;

          if (entry.isIntersecting && position === middle) {
            entry.target.play(); // Play only if it's the center video and in viewport
          } else {
            entry.target.pause(); // Pause if it's not in viewport or not the center video
            entry.target.currentTime = 0; // Reset to the beginning
          }
        });
      },
      { threshold: 0.5 } // Trigger when 50% of the video is visible
    );

    // Observe all videos
    videoRefs.current.forEach((video) => {
      if (video) {
        observer.observe(video);
      }
    });

    // Cleanup observer on component unmount
    return () => {
      if (observer) {
        videoRefs.current.forEach((video) => {
          if (video) {
            observer.unobserve(video);
          }
        });
        observer.disconnect();
      }
    };
  }, [currentIndex, videos.length, middle]);

  const nextSlide = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % videos.length);
  };

  const prevSlide = () => {
    setCurrentIndex(
      (prevIndex) => (prevIndex - 1 + videos.length) % videos.length
    );
  };

  const getPositionStyles = (index) => {
    const position = (index - currentIndex + videos.length) % videos.length;
    const baseTranslateX = 350; // Distance between slides
    const scale = position === middle ? 1.2 : 0.8; // Larger for center video
    const rotation = position === middle ? 0 : position === 0 ? 30 : -30; // Rotate left/right
    const translateX =
      baseTranslateX * (position === 0 ? -1 : position === 2 ? 1 : 0); // Offset for left/right
    const width = position === middle ? "400px" : "250px"; // Larger for center video
    const height = position === middle ? "400px" : "500px"; // Larger for center video

    return {
      transform: `translateX(${translateX}px) scale(${scale}) rotateY(${rotation}deg)`,
      zIndex: position === middle ? 2 : 1,
      opacity: position === middle ? 1 : position > 2 ? 0 : 0.5,
      width: width,
      height: height,
    };
  };

  return (
    <div className="container relative mx-auto flex flex-col items-center justify-center h-screen mt-32 mb-10 w-screen">
      {/* Header */}
      <motion.div
        className="text-center flex flex-col justify-center items-center"
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        viewport={{ once: false, amount: 0.5 }}
      >
        <p className="text-green-600 font-reddit uppercase text-sm font-semibold mb-3">
          {content.title}
        </p>
        <h2 className="font-reddit text-[28px] xl:text-[40px] 2xl:text-[48px] text-primarytext mb-2 font-medium w-auto lg:text-nowrap">
          {content.subtitle}
        </h2>
      </motion.div>

      {/* video carousel */}
      <div className="container relative mx-auto mt-20 flex flex-col items-center justify-center h-screen w-screen">
        <motion.div
          className="relative flex items-center justify-center w-full h-[500px]"
          style={{ perspective: "1000px" }}
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: false, amount: 0.5 }}
        >
          {videos.map((video, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0 }}
              animate={getPositionStyles(index)}
              transition={{ duration: 0.8 }}
              className="absolute rounded-lg bg-black overflow-hidden"
            >
              <div
                className="h-full w-full"
                style={{ transformStyle: "preserve-3d" }}
              >
                <video
                  ref={(el) => (videoRefs.current[index] = el)}
                  src={video.url}
                  className="h-full w-full object-cover"
                  loop
                  muted
                  playsInline
                  preload="metadata"
                />
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Arrow Icons */}
        <div className="flex justify-center gap-20 mt-8">
          <button onClick={prevSlide} aria-label="Previous video">
            <GoArrowLeft size={25} color="#07958F" />
          </button>
          <button onClick={nextSlide} aria-label="Next video">
            <GoArrowRight size={25} color="#07958F" />
          </button>
        </div>

        {/* description and count */}
        <div className="flex justify-between w-full mt-10 px-2 lg:px-32">
          <p className="text-gray-500 mb-10 text-[14px] xl:text-[18px] 2xl:text-[18px] md:max-w-xl max-w-60">
            {content.description}
          </p>
          <p className="text-primary1 md:text-5xl text-xl mb-10 font-bold font-reddit">
            {`0${currentIndex + 1} / 0${videos.length}`}
          </p>
        </div>
      </div>
    </div>
  );
}

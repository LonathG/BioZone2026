"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView } from "framer-motion";
import { useNavigate } from "@/components/links";
import { FaPlus } from "react-icons/fa";
import { useCms } from "@/components/cms";
import Picture from "@/components/Picture";

const green = "text-white shadow ring-1 ring-inset bg-gradient-to-r from-primary1 to-primary2";
const photo = "bg-gray-100 shadow ring-1 ring-inset ring-gray-200";

// Counts up from zero the first time it is seen.
const Counter = ({ to, suffix = "+" }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return undefined;
    const controls = animate(0, to, { duration: 1, ease: "linear", onUpdate: (v) => setValue(Math.round(v)) });
    return () => controls.stop();
  }, [inView, to]);

  return <span ref={ref}>{value}{suffix}</span>;
};

const Reveal = ({ delay = 0.5, ...props }) => (
  <motion.div
    initial={{ opacity: 0, y: 50 }}
    whileInView={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay }}
    viewport={{ once: true, amount: 0.1 }}
    {...props}
  />
);

// A photo moved up inside its tile. It always reaches the bottom edge.
const Shifted = ({ image, up }) => (
  <Picture
    image={image}
    sizes="(min-width: 1024px) 45vw, 90vw"
    className="absolute object-cover w-full h-auto"
    style={{ top: -up, minHeight: `calc(100% + ${up}px)` }}
  />
);

const NumberAndText = ({ number, text }) => (
  <>
    <p className="text-4xl text-center "><Counter to={number} /></p>
    <p className="px-12 text-4xl">|</p>
    <p className="text-lg text-center">{text}</p>
  </>
);

const Gallery = ({ content }) => {
  const { language } = useCms();
  const navigate = useNavigate();
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const si = language === "si";
  const [img1, img2, img3, img4, img5, img6, img7, img8, img9] = content.photos.map((p) => p.image);

  // Desktop tile: the others blur while one is pointed at.
  const tile = (index, delay, className) => ({
    delay,
    className: `relative lg:h-[35vh] rounded-xl overflow-hidden ${className} ${
      hoveredIndex !== null && hoveredIndex !== index ? "blur-sm" : ""
    }`,
    onMouseEnter: () => setHoveredIndex(index),
    onMouseLeave: () => setHoveredIndex(null),
  });

  const journey = si ? (
    <>
      <span className="flex items-center justify-center">
        වසර {content.journeyNumber} <FaPlus className="text-sm w-fit" />
      </span>
      {content.completedJourney}
    </>
  ) : (
    content.completedJourney
  );
  const years = !si && <Counter to={content.journeyNumber} suffix="Y+" />;

  return (
    <section className="relative overflow-hidden  py-5 lg:py-0 h-full lg:h-full">
      <div className="relative flex flex-col justify-center w-full px-0 lg:px-32 h-full py-0 lg:py-12 mx-auto gap-8">
        <div className="py-2 flex flex-col  text-center justify-center items-center">
          <h3 className=" text-green-600 font-reddit uppercase text-sm font-semibold mb-3">{content.gallery}</h3>
          <h2 className="font-reddit text-[28px] xl:text-[40px] 2xl:text-[48px] text-primarytext mb-2 font-medium w-auto lg:text-nowrap">
            {content.title}
          </h2>
          <p className="text-gray-500 mb-5 font-sans text-[14px] px-8 lg:px-0 xl:text-[18px] 2xl:text-[18px]">
            {content.description}
          </p>
        </div>
        <div className="pt-0 lg:pt-6 py-2 px-5 overflow-hidden mx-auto mt-0 text-gray-500  border-neutral-200 text-balance">
          {/* Desktop Gallery */}
          <div className="hidden lg:grid grid-cols-1   gap-4 md:grid-cols-4 lg:grid-cols-7  grid-flow-row">
            <Reveal {...tile(0, 0.1, `${photo} col-span-3`)}><Shifted image={img1} up={20} /></Reveal>
            <Reveal {...tile(1, 0.2, `${green} flex items-center justify-center p-6`)}>
              <p className="text-2xl text-center">
                {journey}
                <br />
                <br />
                {years}
              </p>
            </Reveal>
            <Reveal {...tile(2, 0.3, `${photo} col-span-3`)}>
              <Picture image={img2} sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover w-full h-full" />
            </Reveal>

            <Reveal {...tile(3, 0.4, `${photo} col-span-4`)}><Shifted image={img4} up={80} /></Reveal>
            <Reveal {...tile(4, 0.5, `${photo} col-span-3 flex flex-col gap-4`)}>
              <Picture image={img9} sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover w-full h-[50%] rounded-xl" />
              <div className={`flex items-center justify-center p-6 h-[50%] rounded-xl ${green}`}>
                <NumberAndText number={content.feedbackNumber} text={content.positiveFeedback} />
              </div>
            </Reveal>

            <Reveal {...tile(5, 0.5, `${green} col-span-3 flex flex-col items-center justify-center p-6`)}>
              <p className={`font-semibold text-center ${si ? "text-2xl" : "mb-12 text-4xl"}`}>{content.inspiringMoments}</p>
              {!si && <p className="text-xl text-center">{content.description}</p>}
            </Reveal>
            <Reveal {...tile(6, 0.5, `${photo} col-span-4`)}>
              <Picture image={img5} sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover w-full h-full" />
            </Reveal>

            <Reveal {...tile(7, 0.5, `${photo} col-span-3`)}>
              <Picture image={img6} sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover w-full h-full" />
            </Reveal>
            <Reveal {...tile(8, 0.5, `${photo} col-span-3`)}>
              <Picture image={img7} sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover w-full h-full" />
            </Reveal>
            <Reveal {...tile(9, 0.5, `${green} flex items-center justify-center p-6`)}>
              <p className="text-2xl text-center">
                {content.galleryView}
                <br />
                <Counter to={content.viewsNumber} />
              </p>
            </Reveal>

            <Reveal {...tile(10, 0.5, `${photo} col-span-3 flex flex-col gap-4`)}>
              <div className="relative flex w-full h-[50%] rounded-xl overflow-hidden"><Shifted image={img3} up={64} /></div>
              <div className={`flex items-center justify-center p-6 h-[50%] rounded-xl ${green}`}>
                <NumberAndText number={content.usersNumber} text={content.registeredUsers} />
              </div>
            </Reveal>
            <Reveal {...tile(11, 0.5, `${photo} col-span-4`)}><Shifted image={img8} up={20} /></Reveal>
          </div>

          {/* Mobile Gallery */}
          <div className="flex lg:hidden gap-4 flex-col">
            <MobilePhoto image={img1} />
            <Reveal className={`flex items-center justify-center p-6 h-[15vh] rounded-[8px] ${green}`}>
              <NumberAndText number={content.feedbackNumber} text={content.positiveFeedback} />
            </Reveal>
            <MobilePhoto image={img2} />
            <MobilePhoto image={img4} />
            <Reveal delay={0.2} className={`min-h-[15vh] flex items-center justify-center p-6 rounded-[8px] ${green}`}>
              <p className="text-2xl text-center">
                {journey}
                <br />
                {years}
              </p>
            </Reveal>
            <MobilePhoto image={img5} />
            <MobilePhoto image={img3} />
            <Reveal className={`min-h-[35vh] flex flex-col items-center justify-center p-6 rounded-xl ${green}`}>
              <p className="mb-5 text-[22px] font-semibold text-center">{content.inspiringMoments}</p>
              {!si && <p className="text-xl text-center">{content.description}</p>}
            </Reveal>
            <MobilePhoto image={img9} />
            <MobilePhoto image={img6} />
            <Reveal className={`min-h-[15vh] flex items-center justify-center p-6 rounded-[8px] ${green}`}>
              <p className="flex flex-col gap-5 text-2xl text-center">
                {content.galleryView}
                <Counter to={content.viewsNumber} />
              </p>
            </Reveal>
            <MobilePhoto image={img7} />
            <Reveal className={`flex items-center justify-center p-6 rounded-[8px] ${green}`}>
              <NumberAndText number={content.usersNumber} text={content.registeredUsers} />
            </Reveal>
            <MobilePhoto image={img8} />
          </div>
        </div>
        <Reveal className="flex w-full justify-center items-center">
          <button
            className="text-primary1 border-2 bg-white border-primary1  hover:scale-[1.02] rounded-[8px] h-[48px] w-auto hover:text-primaryHover2 transition-all duration-200 px-2"
            onClick={() => navigate("/gallery")}
          >
            {content.loadMore}
          </button>
        </Reveal>
      </div>
    </section>
  );
};

const MobilePhoto = ({ image }) => (
  <Reveal delay={0.3} className={`h-[35vh] rounded-[8px] overflow-hidden ${photo}`}>
    <Picture image={image} sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover w-full h-full" />
  </Reveal>
);

export default Gallery;

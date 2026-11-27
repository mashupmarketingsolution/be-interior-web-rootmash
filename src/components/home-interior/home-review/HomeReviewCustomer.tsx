"use client";
import { CmsText, CmsSection } from "@/components/cms/Editable";
import { homeInteriorPageClientReviewApi } from "@/axios/axios";
import SwiperButtons from "@/components/home/Home-section/SwiperButtons";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import Image from "next/image";
import React from "react";
import "swiper/css";
import "swiper/css/autoplay";
import { Autoplay } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

interface HomeClientReviewType {
  ms: number;
  query: string;
  result: {
    _id: string;
    name: string;
    review: string;
    clientimage: string;
  }[];
  syncTags: string[];
}

const fetchHomeInteriorPageClientReview = async () => {
  try {
    const res = await homeInteriorPageClientReviewApi();
    if (res.status !== 200) {
      throw new Error("Error While Feching Data");
    }
    return res.data;
  } catch (error: unknown) {
    if (process.env.NODE_ENV === "development") {
      console.error("HomeInteriorClientReviewFetchError", (error instanceof Error ? error.message : "Unknown error"));
    }
    throw error;
  }
};

const HomeCustomerReview = () => {
  const { data, isLoading, isError } = useQuery<HomeClientReviewType>({
    queryKey: ["home-interior-review"],
    queryFn: fetchHomeInteriorPageClientReview,
  });
  const result = data?.result || [];
  if (process.env.NODE_ENV === "development") {
    console.log("homeinteriorClientReview", result);
  }
  return (
    <CmsSection section="section-b308599ab361"><div className="flex flex-col w-full items-center justify-center mt-6 md:mt-16 px-4 py-6 md:p-10 bg- h-180 mb-10 md:mb-30">
      <h2 data-heading-tone="dark" className="text-2xl md:text-3xl lg:text-5xl font-montagu text-secondary tracking-wide font-bold "><CmsText section="section-b308599ab361" entryKey="heading-2475089572c2" fallback={"Check some review"} original={<>
        Check some review
      </>} /></h2>
      <h2 data-heading-tone="dark" className="text-2xl md:text-3xl lg:text-5xl font-montagu text-[#111111] tracking-wide font-bold "><CmsText section="section-b308599ab361" entryKey="heading-4cf8c789ace3" fallback={"Of our customers"} original={<>
        Of our customers
      </>} /></h2>

      <div className="flex flex-col  md:flex-row items-center justify-center gap-8 mt-8 w-full max-w-7xl">
        <div className="w-full max-w-8xl mt-10 h-110 rounded-lg">
          {isLoading ? (
            <div className="w-full max-w-7xl ">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.75 md:gap-5 lg:gap-7.5 h-100 w-full">
                <div className="relative flex flex-col items-center justify-center h-full min-h-87.5 bg-zinc-200/80 rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
                  <div className="w-9 h-9 border-4 border-zinc-300/50 border-t-primary rounded-full animate-spin"></div>
                </div>

                <div className="relative flex-col items-center justify-center h-full min-h-87.5 bg-zinc-200/80 rounded-xl border border-zinc-200 shadow-sm overflow-hidden hidden md:flex">
                  <div className="w-9 h-9 border-4 border-zinc-300/50 border-t-primary rounded-full animate-spin"></div>
                </div>

                <div className="relative flex-col items-center justify-center h-full min-h-87.5 bg-zinc-200/80 rounded-xl border border-zinc-200 shadow-sm overflow-hidden hidden lg:flex">
                  <div className="w-9 h-9 border-4 border-zinc-300/50 border-t-primary rounded-full animate-spin"></div>
                </div>
              </div>
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center text-rose-500 h-100 w-full bg-white rounded-xl p-6 border border-rose-100 shadow-md">
              <h3 data-heading-tone="dark" className="font-bold text-lg text-center"><CmsText section="section-b308599ab361" entryKey="heading-c34a8716d5ab" fallback={"Failed to load projects. Please try again!"} original={<>
                Failed to load projects. Please try again!
              </>} /></h3>
            </div>
          ) : result && result.length > 0 ? (
            <Swiper
              breakpoints={{
                320: { slidesPerView: 1, spaceBetween: 15 },
                640: { slidesPerView: 2, spaceBetween: 20 },
                1024: { slidesPerView: 3, spaceBetween: 25 },
                1280: { slidesPerView: 3, spaceBetween: 30 },
              }}
              key={result.length > 3 ? "loop" : "rewind"}
              loop={result.length > 3}
              rewind={result.length <= 3}
              modules={[Autoplay]}
              autoplay={{
                delay: 3000,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              }}
              className="bg-transparent h-full p-4 rounded-xl"
            >
              {result.map((data) => (
                <SwiperSlide key={data._id} className="pt-16 pb-8 px-4 h-auto">
                  <div className="relative bg-white rounded-[2rem] p-8 sm:px-12 sm:pb-12 text-center shadow-sm hover:shadow-md transition-shadow duration-300 max-w-lg mx-auto h-full flex flex-col">
               {/* Top Centered Floating Avatar */}
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full border-[4px] border-white bg-primary shadow-sm shrink-0 flex items-center justify-center">
                  <span className="text-white text-2xl font-bold tracking-wide">
                    {data.name
                      .split(" ")
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </span>
                </div>

                    {/* Name and Designation */}
                    <div className="mt-8 shrink-0">
                      <h3 data-heading-tone="dark" className="text-2xl text-[#4A3F35] font-serif tracking-wide">
                        <CmsText section="section-b308599ab361" fallback={data.name} />
                      </h3>
                    </div>

                    <p className="mt-5 text-[#5C544D] text-lg leading-relaxed font-light flex-grow">
                      &quot;{data.review}&quot;
                    </p>


                  </div>
                </SwiperSlide>
              ))}
            </Swiper>
          ) : (
            <div className="w-full max-w-7xl mt-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.75 md:gap-[20px] lg:gap-7.5 mt-10 h-100 w-full">
                <div className=" flex flex-col items-center justify-center h-full min-h-[350px] bg-zinc-200/80 rounded-xl border text-primary font-medium text-xl border-zinc-200 shadow-sm overflow-hidden"><CmsText section="section-b308599ab361" entryKey="text-e4cafc33c365" fallback={"Oops ! Project Will be Uploaded"} /></div>

                <div className="hidden md:flex flex-col items-center justify-center h-full min-h-[350px] bg-zinc-200/80 rounded-xl border text-primary font-medium text-xl border-zinc-200 shadow-sm overflow-hidden"><CmsText section="section-b308599ab361" entryKey="text-0b44347bbeab" fallback={"Oops ! Project Will be Uploaded"} /></div>

                <div className="hidden lg:flex flex-col items-center justify-center h-full min-h-[350px] bg-zinc-200/80 rounded-xl border text-primary font-medium text-xl border-zinc-200 shadow-sm overflow-hidden"><CmsText section="section-b308599ab361" entryKey="text-237a3d0a1227" fallback={"Oops ! Project Will be Uploaded"} /></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div></CmsSection>
  );
};

export default HomeCustomerReview;

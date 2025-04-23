import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { ImageCropper } from "@/components/ui/image-cropper";
import { useToast } from "@/hooks/use-toast";

const Hero = () => {
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [processedImages, setProcessedImages] = useState<Array<{
    originalName: string;
    fileName: string;
    width: number;
    height: number;
    url: string;
  }>>([]);
  const { toast } = useToast();

  const handleImagesChange = (images: File[]) => {
    setSelectedImages(images);
  };

  return (
    <section className="pt-20 sm:pt-24 md:pt-32 lg:pt-40 pb-16 sm:pb-20 md:pb-24 px-4 sm:px-6 md:px-8 lg:px-12 max-w-7xl mx-auto">
      <div className="max-w-5xl mx-auto text-center">
        <motion.h1 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
          className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-light tracking-tight mb-4 sm:mb-6 md:mb-8"
        >
          <span className="block sm:inline">Create with freedom.{" "}</span>
          <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
            Post with confidence.
          </span>
          <br className="hidden xs:block" />
          <span className="block sm:inline">Reclaim your{" "}</span>
          <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
            creative time.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-gray-500 text-base sm:text-lg md:text-xl max-w-xs sm:max-w-lg md:max-w-2xl mx-auto mb-4 sm:mb-6"
        >
          Stop stressing about what to post next. Auto Post helps you create authentic, 
          engaging content that resonates with your audience while giving you back 
          hours of your life every week.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="max-w-full sm:max-w-2xl md:max-w-3xl lg:max-w-4xl mx-auto mb-8 sm:mb-10 md:mb-12 
            border border-gray-200 shadow-lg rounded-lg sm:rounded-xl p-3 sm:p-4 md:p-6 bg-white"
        >
          <div className="mb-3 sm:mb-4 md:mb-6 text-left">
            <h2 className="text-lg sm:text-xl font-medium mb-1 sm:mb-2">Express Yourself Without Stress</h2>
            <p className="text-gray-500 text-sm sm:text-base">
              Drop your photos and videos here. We'll turn them into engaging content that feels authentic to your voice.
            </p>
          </div>
          <ImageCropper onImagesChange={handleImagesChange} maxFiles={10} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-6"
        >
          <Button
            asChild
            variant="outline"
            className="px-6 sm:px-8 py-4 sm:py-6 rounded-full border border-gray-300 
              hover:border-black hover:scale-105 transition-all duration-200 
              w-full sm:w-auto text-sm sm:text-base"
          >
            <a href="#features" onClick={(e) => {
              e.preventDefault();
              const element = document.querySelector("#features");
              if (element) {
                element.scrollIntoView({ behavior: "smooth" });
              }
            }}>
              How It Works
            </a>
          </Button>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.4 }}
        className="mt-12 sm:mt-16 md:mt-20 overflow-hidden rounded-xl sm:rounded-2xl shadow-xl sm:shadow-2xl"
      >
        <img
          src="https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?ixlib=rb-4.0.3&auto=format&fit=crop&w=2069&q=80"
          alt="Instagram automation showcase"
          className="w-full h-auto object-cover"
          loading="lazy"
        />
      </motion.div>
    </section>
  );
};

export default Hero;

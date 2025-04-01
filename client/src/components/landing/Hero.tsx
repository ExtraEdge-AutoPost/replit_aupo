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
    <section className="pt-32 pb-20 md:pt-40 md:pb-28 px-6 md:px-12 max-w-7xl mx-auto">
      <div className="max-w-5xl mx-auto text-center">
        <motion.h1 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
          className="text-4xl md:text-6xl lg:text-7xl font-light tracking-tight mb-8"
        >
          10 posts.{" "}
          <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
            5 seconds.
          </span>
          <br />
          Instagram{" "}
          <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
            automated.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-gray-500 text-lg md:text-xl max-w-2xl mx-auto mb-6"
        >
          We generate stunning Instagram content for you. No hassle, no more thinking. 
          Just beautiful posts that connect with your audience, automatically.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="max-w-4xl mx-auto mb-8"
        >
          <ImageCropper onImagesChange={handleImagesChange} maxImages={10} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-6"
        >
          <Button 
            asChild
            className="px-8 py-6 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:opacity-90 hover:scale-105 transition-all duration-200 w-full sm:w-auto"
          >
            <a href="#pricing" onClick={(e) => {
              e.preventDefault();
              const element = document.querySelector("#pricing");
              if (element) {
                element.scrollIntoView({ behavior: "smooth" });
              }
            }}>
              Try Free
            </a>
          </Button>
          <Button
            asChild
            variant="outline"
            className="px-8 py-6 rounded-full border border-gray-300 hover:border-black hover:scale-105 transition-all duration-200 w-full sm:w-auto"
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
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.4 }}
        className="mt-20 overflow-hidden rounded-2xl shadow-2xl"
      >
        <img
          src="https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?ixlib=rb-4.0.3&auto=format&fit=crop&w=2069&q=80"
          alt="Instagram automation showcase"
          className="w-full h-auto object-cover"
        />
      </motion.div>
    </section>
  );
};

export default Hero;

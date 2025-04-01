import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

const Hero = () => {
  return (
    <section className="pt-32 pb-20 md:pt-40 md:pb-28 px-6 md:px-12 max-w-7xl mx-auto">
      <div className="max-w-5xl mx-auto text-center">
        <motion.h1 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
          className="text-4xl md:text-6xl lg:text-7xl font-light tracking-tight mb-8"
        >
          Designed for{" "}
          <span className="bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent font-normal">
            innovation.
          </span>
          <br />
          Built for{" "}
          <span className="bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent font-normal">
            tomorrow.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-gray-500 text-lg md:text-xl max-w-2xl mx-auto mb-12"
        >
          Introducing our groundbreaking product that combines elegant design with cutting-edge 
          technology to transform the way you experience the digital world.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-6"
        >
          <Button 
            asChild
            className="px-8 py-6 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:opacity-90 hover:scale-105 transition-all duration-200 w-full sm:w-auto"
          >
            <a href="#buy" onClick={(e) => {
              e.preventDefault();
              const element = document.querySelector("#buy");
              if (element) {
                element.scrollIntoView({ behavior: "smooth" });
              }
            }}>
              Buy Now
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
              Learn More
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
          src="https://images.unsplash.com/photo-1595303526913-c7037797ebe7?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2069&q=80"
          alt="Product showcase"
          className="w-full h-auto object-cover"
        />
      </motion.div>
    </section>
  );
};

export default Hero;

import { motion } from "framer-motion";
import { Check } from "lucide-react";

const DesignShowcase = () => {
  const features = [
    "User-friendly interface for any skill level",
    "Beautiful templates for every industry",
    "One-click posting to Instagram"
  ];

  return (
    <section id="how" className="py-24 px-6 md:px-12">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="md:w-1/2 md:pr-12 mb-12 md:mb-0"
          >
            <h2 className="text-3xl md:text-5xl font-light mb-6">
              So simple,{" "}
              <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
                it's magical
              </span>
            </h2>
            <p className="text-gray-500 text-lg mb-8">
              We've made Instagram content creation effortless. Just connect your account, 
              choose your style, and let us do the rest. Beautiful posts that feel authentically you.
            </p>
            <ul className="space-y-4">
              {features.map((feature, index) => (
                <motion.li
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.1 * index }}
                  className="flex items-start"
                >
                  <div className="text-pink-500 mr-3 flex-shrink-0">
                    <Check className="h-6 w-6" />
                  </div>
                  <span>{feature}</span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="md:w-1/2"
          >
            <img
              src="https://images.unsplash.com/photo-1585103814968-cd29f409d3ca?ixlib=rb-4.0.3&auto=format&fit=crop&w=900&q=60"
              alt="Instagram automation interface"
              className="rounded-2xl shadow-xl w-full"
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default DesignShowcase;

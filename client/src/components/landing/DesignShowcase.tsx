import { motion } from "framer-motion";
import { Check } from "lucide-react";

const DesignShowcase = () => {
  const features = [
    "Feel confident sharing your authentic voice with your audience",
    "Build meaningful connections instead of chasing metrics",
    "Enjoy the creative process again without the pressure"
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
              Rediscover your{" "}
              <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
                creative joy
              </span>
            </h2>
            <p className="text-gray-500 text-lg mb-8">
              Remember when sharing your passion was fun? We help you reclaim that feeling
              by removing the stress of content creation while preserving your unique voice.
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
            <div className="rounded-2xl shadow-xl overflow-hidden border border-gray-200">
              <div className="bg-white p-4">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="h-3 w-3 rounded-full bg-red-500"></div>
                  <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
                  <div className="h-3 w-3 rounded-full bg-green-500"></div>
                  <div className="ml-2 text-sm text-gray-500">Instagram Automation Dashboard</div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm font-medium mb-2">Content Queue</div>
                    <div className="flex items-center text-sm text-gray-500 mb-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      <div>10 posts scheduled</div>
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                      <div>3 drafts in progress</div>
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm font-medium mb-2">Analytics</div>
                    <div className="flex items-center text-sm text-gray-500 mb-1">
                      <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                      <div>+24% engagement</div>
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <div className="w-2 h-2 bg-pink-500 rounded-full mr-2"></div>
                      <div>752 new followers</div>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 bg-gray-50 p-4 rounded-lg">
                  <div className="text-sm font-medium mb-2">Recent Posts</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3].map((item) => (
                      <div key={item} className="aspect-square bg-gray-200 rounded-md flex items-center justify-center">
                        <div className="text-xs text-gray-400">Post {item}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default DesignShowcase;

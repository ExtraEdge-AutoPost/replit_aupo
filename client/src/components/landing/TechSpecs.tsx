import { motion } from "framer-motion";

const TechSpecs = () => {
  const specs = [
    {
      title: "Powerful Performance",
      description:
        "Advanced processing capabilities that handle complex tasks with ease.",
    },
    {
      title: "All-Day Battery",
      description:
        "Intelligent power management for extended use without compromise.",
    },
    {
      title: "Next-Gen Connectivity",
      description:
        "Seamless integration with your digital ecosystem and devices.",
    },
    {
      title: "Advanced AI",
      description:
        "Intelligent features that learn and adapt to your preferences.",
    },
  ];

  return (
    <section id="tech" className="py-24 px-6 md:px-12 bg-black text-white">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-3xl md:text-5xl font-light mb-6"
          >
            Powered by{" "}
            <span className="bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent font-normal">
              innovation
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-gray-400 text-lg max-w-2xl mx-auto"
          >
            Cutting-edge technology meets elegant design to deliver an
            uncompromising experience.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <img
              src="https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1964&q=80"
              alt="Product technology"
              className="rounded-2xl w-full h-96 object-cover"
            />
          </motion.div>
          <div className="flex flex-col justify-center">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {specs.map((spec, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.1 * index }}
                  className="border border-gray-800 rounded-xl p-6"
                >
                  <h3 className="text-xl font-medium mb-2">{spec.title}</h3>
                  <p className="text-gray-400">{spec.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TechSpecs;

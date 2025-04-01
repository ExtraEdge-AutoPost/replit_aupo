import { motion } from "framer-motion";

const TechSpecs = () => {
  const specs = [
    {
      title: "AI-Generated Images",
      description:
        "Stunning visuals created specifically for your brand by our advanced AI system.",
    },
    {
      title: "Copywriting Engine",
      description:
        "Compelling captions and hashtags that engage your audience and boost reach.",
    },
    {
      title: "Analytics Integration",
      description:
        "See exactly how your content performs and gain insights for future posts.",
    },
    {
      title: "Smart Scheduling",
      description:
        "Posts at optimal times based on when your audience is most active.",
    },
  ];

  return (
    <section id="examples" className="py-24 px-6 md:px-12 bg-black text-white">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-3xl md:text-5xl font-light mb-6"
          >
            Your content{" "}
            <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
              gallery
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-gray-400 text-lg max-w-2xl mx-auto"
          >
            Here's what we can create for you. Ten beautiful posts in just five seconds,
            ready to capture your audience's attention.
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
              src="https://images.unsplash.com/photo-1560179707-f14e90ef3623?ixlib=rb-4.0.3&auto=format&fit=crop&w=1964&q=80"
              alt="Instagram content gallery"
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

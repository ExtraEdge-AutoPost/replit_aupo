import { motion } from "framer-motion";
import { Clock, Sparkles, Zap } from "lucide-react";

const Features = () => {
  const features = [
    {
      icon: <Zap className="h-6 w-6 text-white" />,
      title: "5-Second Creation",
      description:
        "Generate 10 Instagram-ready posts in just 5 seconds. No wait time, no complex setup.",
    },
    {
      icon: <Sparkles className="h-6 w-6 text-white" />,
      title: "AI-Powered Content",
      description:
        "Our advanced AI understands your brand and creates posts that resonate with your audience.",
    },
    {
      icon: <Clock className="h-6 w-6 text-white" />,
      title: "Automated Scheduling",
      description:
        "Set it and forget it. We handle the posting schedule so you can focus on what matters.",
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
      },
    },
  };

  return (
    <section id="features" className="py-24 px-6 md:px-12 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-3xl md:text-5xl font-light mb-6"
          >
            No more{" "}
            <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
              thinking
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-gray-500 text-lg max-w-2xl mx-auto"
          >
            We've simplified Instagram content creation to its essential elements.
            Beautiful posts, zero effort, maximum engagement.
          </motion.p>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {features.map((feature, index) => (
            <motion.div
              key={index}
              variants={itemVariants}
              className="bg-white p-8 rounded-3xl shadow-sm hover:translate-y-[-5px] transition-transform duration-300"
            >
              <div className="h-14 w-14 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 flex items-center justify-center mb-6">
                {feature.icon}
              </div>
              <h3 className="text-xl font-medium mb-3">{feature.title}</h3>
              <p className="text-gray-500">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default Features;

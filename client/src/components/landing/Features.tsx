import { motion } from "framer-motion";
import { Clock, Sparkles, Zap } from "lucide-react";

const Features = () => {
  const features = [
    {
      icon: <Zap className="h-6 w-6 text-white" />,
      title: "End Content Anxiety",
      description:
        "No more staring at a blank screen. Create weeks of engaging content in seconds and feel the relief instantly.",
    },
    {
      icon: <Sparkles className="h-6 w-6 text-white" />,
      title: "Authentic Expression",
      description:
        "Your voice, amplified. Our tools help you craft content that feels uniquely yours while saving hours of time.",
    },
    {
      icon: <Clock className="h-6 w-6 text-white" />,
      title: "Life Freedom",
      description:
        "Reclaim your evenings and weekends. Schedule your entire content calendar and focus on living experiences worth sharing.",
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
            Create with{" "}
            <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
              purpose
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-gray-500 text-lg max-w-2xl mx-auto"
          >
            Content creation shouldn't consume your life. We put the joy back into sharing 
            while helping you build deeper connections with your audience.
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

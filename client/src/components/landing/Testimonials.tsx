import { motion } from "framer-motion";

const Testimonials = () => {
  const testimonials = [
    {
      initials: "SK",
      name: "Sarah Kim",
      position: "Social Media Manager",
      content:
        "InstaAuto saved me hours every week. The content it creates is beautiful and my engagement has increased by 60% in just one month.",
    },
    {
      initials: "RJ",
      name: "Ryan Jackson",
      position: "Small Business Owner",
      content:
        "I was skeptical at first, but InstaAuto feels like having a professional content team on staff. The quality is unmatched and it's incredibly easy to use.",
    },
    {
      initials: "MP",
      name: "Mia Patel",
      position: "Influencer",
      content:
        "My audience has grown 3x faster since using InstaAuto. It creates posts that resonate with my followers while saving me so much time. A game-changer!",
    },
  ];

  return (
    <section className="py-24 px-6 md:px-12">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-3xl md:text-5xl font-light mb-6"
          >
            People{" "}
            <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
              love
            </span>{" "}
            what we create
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-gray-500 text-lg max-w-2xl mx-auto"
          >
            Join thousands of content creators who have discovered the power
            of AI-generated Instagram posts.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 * index }}
              className="bg-gray-50 p-8 rounded-3xl"
            >
              <div className="flex items-center mb-6">
                <div className="h-12 w-12 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 flex items-center justify-center text-white font-medium">
                  {testimonial.initials}
                </div>
                <div className="ml-4">
                  <h4 className="font-medium">{testimonial.name}</h4>
                  <p className="text-gray-500 text-sm">{testimonial.position}</p>
                </div>
              </div>
              <p className="text-gray-500">{testimonial.content}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;

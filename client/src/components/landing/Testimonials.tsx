import { motion } from "framer-motion";

const Testimonials = () => {
  const testimonials = [
    {
      initials: "SK",
      name: "Sarah Kim",
      position: "Content Creator",
      content:
        "Auto Post gave me my weekends back. I post more regularly and my audience is growing faster than ever.",
    },
    {
      initials: "RJ",
      name: "Ryan Jackson",
      position: "Small Business Owner",
      content:
        "I save 10 hours every week. My posts sound like me but I don't have to write them. Game changer for my business.",
    },
    {
      initials: "MP",
      name: "Mia Patel",
      position: "Lifestyle Creator",
      content:
        "I was ready to quit before finding Auto Post. Now I schedule a month of content in one hour. My engagement is up 45%.",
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
            Real{" "}
            <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
              results
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-gray-500 text-lg max-w-2xl mx-auto"
          >
            See what our customers achieve with just a few clicks.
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

import { motion } from "framer-motion";

const Testimonials = () => {
  const testimonials = [
    {
      initials: "JD",
      name: "Jane Doe",
      position: "Creative Director",
      content:
        "The attention to detail is remarkable. Every interaction feels thoughtfully designed, making my workflow more efficient and enjoyable.",
    },
    {
      initials: "MS",
      name: "Mark Smith",
      position: "Tech Entrepreneur",
      content:
        "I've tried many similar products, but this one stands apart with its elegant design and powerful performance. It's changed how I work.",
    },
    {
      initials: "AL",
      name: "Amy Lee",
      position: "Product Designer",
      content:
        "The seamless integration with my existing tools makes this an essential part of my creative process. I can't imagine working without it.",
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
            What people are{" "}
            <span className="bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent font-normal">
              saying
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-gray-500 text-lg max-w-2xl mx-auto"
          >
            Join the community of satisfied customers who have transformed their
            experience.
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
                <div className="h-12 w-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-medium">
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

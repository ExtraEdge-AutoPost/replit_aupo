import { motion } from "framer-motion";

const Testimonials = () => {
  const testimonials = [
    {
      initials: "SK",
      name: "Sarah Kim",
      position: "Content Creator",
      content:
        "Auto Post gave me my weekends back. I no longer feel anxious about what to post or guilty when I miss a day. I'm more present in my actual life while still growing my online community.",
    },
    {
      initials: "RJ",
      name: "Ryan Jackson",
      position: "Small Business Owner",
      content:
        "The mental relief is incredible. Before Auto Post, I'd spend hours stressing over captions and hashtags. Now I can focus on running my business while maintaining an authentic presence online.",
    },
    {
      initials: "MP",
      name: "Mia Patel",
      position: "Lifestyle Creator",
      content:
        "I was burning out from content creation pressure until I found Auto Post. Now I create from a place of joy and inspiration rather than obligation. My audience feels the difference.",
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
            Stories of{" "}
            <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
              transformation
            </span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-gray-500 text-lg max-w-2xl mx-auto"
          >
            Hear from creators who've found balance between digital presence and real life.
            Their stories might sound familiar.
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

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

const CtaSection = () => {
  return (
    <section id="pricing" className="py-24 px-6 md:px-12 bg-gradient-to-r from-pink-600 to-purple-600 text-white">
      <div className="max-w-7xl mx-auto text-center">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-3xl md:text-5xl font-light mb-6"
        >
          Ready to reclaim your time and creativity?
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-white/80 text-lg max-w-2xl mx-auto mb-12"
        >
          Join creators who've rediscovered their passion by eliminating content stress.
          Experience the joy of authentic sharing without the burnout.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 md:p-12 max-w-4xl mx-auto"
        >
          <div className="flex flex-col md:flex-row space-y-6 md:space-y-0 md:space-x-6 items-center justify-between">
            <div className="text-left">
              <h3 className="text-2xl font-medium mb-2">Creative Freedom Plan</h3>
              <p className="text-white/80 mb-1">Invest in your wellbeing</p>
              <div className="flex items-baseline">
                <span className="text-4xl font-light">$19</span>
                <span className="text-white/80 ml-2">/month</span>
              </div>
            </div>
            <Button 
              asChild
              className="px-8 py-6 rounded-full bg-white text-pink-600 hover:bg-white/90 hover:scale-105 transition-transform duration-200 w-full md:w-auto"
            >
              <a href="#">Start Your Creative Journey</a>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CtaSection;

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

const DesignShowcase = () => {
  const { t } = useTranslation();

  const features = [
    t("designShowcase.feature1"),
    t("designShowcase.feature2"),
    t("designShowcase.feature3"),
  ];

  const mockupSections = [
    {
      title: t("designShowcase.mockup.contentQueue.title"),
      items: [
        t("designShowcase.mockup.contentQueue.scheduled"),
        t("designShowcase.mockup.contentQueue.drafts"),
      ],
      colors: ["bg-green-500", "bg-blue-500"],
    },
    {
      title: t("designShowcase.mockup.analytics.title"),
      items: [
        t("designShowcase.mockup.analytics.engagement"),
        t("designShowcase.mockup.analytics.followers"),
      ],
      colors: ["bg-purple-500", "bg-pink-500", "bg-yellow-500"],
    },
    {
      title: t("designShowcase.mockup.recentPosts.title"),
      items: [1, 2, 3].map((num) =>
        t("designShowcase.mockup.recentPosts.post", { number: num }),
      ),
      colors: ["bg-gray-200", "bg-gray-200", "bg-gray-200"],
    },
  ];

  return (
    <section id="design-showcase" className="py-24 px-6 md:px-12">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center">
          {/* Left Side - Text */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="md:w-1/2 md:pr-12 mb-12 md:mb-0"
          >
            <h2 className="text-3xl md:text-5xl font-light mb-6">
              {t("designShowcase.title")}
            </h2>
            <p className="text-gray-500 text-lg mb-8">
              {t("designShowcase.subtitle")}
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

          {/* Right Side - Mockup */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="md:w-1/2"
          >
            <div className="rounded-2xl shadow-xl overflow-hidden border border-gray-200 bg-white p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="h-3 w-3 rounded-full bg-red-500"></div>
                <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
                <div className="h-3 w-3 rounded-full bg-green-500"></div>
                <div className="ml-2 text-sm text-gray-500">
                  {t("designShowcase.mockup.title")}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {mockupSections.map((section, sectionIndex) => (
                  <div key={sectionIndex} className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm font-medium mb-2">
                      {section.title}
                    </div>
                    {section.items.map((item, itemIndex) => (
                      <div
                        key={itemIndex}
                        className="flex items-center text-sm text-gray-500 mb-1"
                      >
                        <div
                          className={`w-2 h-2 rounded-full mr-2 ${section.colors[itemIndex]}`}
                        ></div>
                        <div>{item}</div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default DesignShowcase;

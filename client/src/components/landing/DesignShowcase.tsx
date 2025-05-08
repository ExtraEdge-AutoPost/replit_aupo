import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

interface DesignShowcaseProps {
  title: string;
  subtitle: string;
}

const DesignShowcase = ({
  title: propTitle,
  subtitle: propSubtitle,
}: DesignShowcaseProps) => {
  const { t } = useTranslation("");

  const title = t(propTitle, { defaultValue: propTitle });
  const subtitle = t(propSubtitle, { defaultValue: propSubtitle });

  const features = [
    t("designShowcase.feature1"),
    t("designShowcase.feature2"),
    t("designShowcase.feature3"),
  ];

  return (
    <section id="how" className="py-24 px-6 md:px-12">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="md:w-1/2 md:pr-12 mb-12 md:mb-0"
          >
            <h2 className="text-3xl md:text-5xl font-light mb-6">{title}</h2>
            <p className="text-gray-500 text-lg mb-8">{subtitle}</p>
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
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="md:w-1/2"
          >
            <div className="rounded-2xl shadow-xl overflow-hidden border border-gray-200">
              <div className="bg-white p-4">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="h-3 w-3 rounded-full bg-red-500"></div>
                  <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
                  <div className="h-3 w-3 rounded-full bg-green-500"></div>
                  <div className="ml-2 text-sm text-gray-500">
                    {t("designShowcase.mockup.title")}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm font-medium mb-2">
                      {t("designShowcase.mockup.contentQueue.title")}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 mb-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                      <div>
                        {t("designShowcase.mockup.contentQueue.scheduled")}
                      </div>
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                      <div>
                        {t("designShowcase.mockup.contentQueue.drafts")}
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="text-sm font-medium mb-2">
                      {t("designShowcase.mockup.analytics.title")}
                    </div>
                    <div className="flex items-center text-sm text-gray-500 mb-1">
                      <div className="w-2 h-2 bg-purple-500 rounded-full mr-2"></div>
                      <div>
                        {t("designShowcase.mockup.analytics.engagement")}
                      </div>
                    </div>
                    <div className="flex items-center text-sm text-gray-500">
                      <div className="w-2 h-2 bg-pink-500 rounded-full mr-2"></div>
                      <div>
                        {t("designShowcase.mockup.analytics.followers")}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 bg-gray-50 p-4 rounded-lg">
                  <div className="text-sm font-medium mb-2">
                    {t("designShowcase.mockup.recentPosts.title")}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3].map((item) => (
                      <div
                        key={item}
                        className="aspect-square bg-gray-200 rounded-md flex items-center justify-center"
                      >
                        <div className="text-xs text-gray-400">
                          {t("designShowcase.mockup.recentPosts.post", {
                            number: item,
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default DesignShowcase;

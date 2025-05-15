import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

const InstagramInterface = () => {
  const { t } = useTranslation();

  const points = [
    t("instagramInterface.point1"),
    t("instagramInterface.point2"),
    t("instagramInterface.point3"),
  ];

  const sidebarItems = [
    t("instagramInterface.sidebar.Dashboard"),
    t("instagramInterface.sidebar.ContentCalendar"),
    t("instagramInterface.sidebar.PostTemplates"),
    t("instagramInterface.sidebar.Analytics"),
    t("instagramInterface.sidebar.AccountSettings"),
  ];

  return (
    <section id="interface" className="py-16 px-6 md:px-12 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-light mb-4">
            {t("instagramInterface.title")}
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            {t("instagramInterface.subtitle")}
          </p>
        </motion.div>

        <div className="bg-white rounded-xl shadow-xl overflow-hidden border border-gray-100">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="p-4 md:p-6"
          >
            <div className="flex flex-col md:flex-row md:items-start gap-8">
              {/* Sidebar */}
              <div className="md:w-1/5 flex flex-row md:flex-col overflow-x-auto md:overflow-visible gap-4 pb-4 md:pb-0">
                {sidebarItems.map((item, index) => (
                  <div
                    key={index}
                    className={`${
                      index === 0
                        ? "bg-purple-50 text-purple-700 font-medium"
                        : "text-gray-600"
                    } px-4 py-3 rounded-lg whitespace-nowrap md:whitespace-normal flex-shrink-0 md:flex-shrink`}
                  >
                    {item}
                  </div>
                ))}
              </div>

              {/* Main content */}
              <div className="md:w-4/5 bg-gray-50 rounded-lg p-4 md:p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-medium">
                    {t("instagramInterface.yourPosts")}
                  </h3>
                  <button className="bg-gradient-to-r from-pink-500 to-purple-500 text-white px-4 py-2 rounded-lg">
                    {t("instagramInterface.newPostButton")}
                  </button>
                </div>

                {/* Post Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1, 2, 3, 4, 5, 6].map((item) => (
                    <div
                      key={item}
                      className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden"
                    >
                      <div className="aspect-square bg-gray-200 relative">
                        <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                          {t("instagramInterface.postPreview", {
                            number: item,
                          })}
                        </div>
                      </div>
                      <div className="p-3">
                        <div className="flex justify-between items-center">
                          <div className="text-sm font-medium">
                            {t("instagramInterface.postNumber", {
                              number: item,
                            })}
                          </div>
                          <div className="text-xs text-gray-500">
                            {t("instagramInterface.scheduledStatus")}
                          </div>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {t("instagramInterface.scheduledDate", {
                            date: item + 10,
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-8 text-center"
        >
          <ul className="text-gray-500 flex flex-col items-center gap-2">
            {points.map((point, index) => (
              <li key={index} className="inline-flex items-center">
                <Check className="h-4 w-4 text-green-500 mr-2" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
};

export default InstagramInterface;

import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, Phone, Instagram } from "lucide-react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const formSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  message: z.string().min(5),
});

const ContactSection = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      message: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      toast({
        title: t("contactSection.formSuccess.title"),
        description: t("contactSection.formSuccess.description"),
      });
      form.reset();
    }, 1000);
  }

  const contactInfo = [
    {
      icon: <Mail className="h-5 w-5 text-white" />,
      title: t("contactSection.contactInfo.email.title"),
      details: t("contactSection.contactInfo.email.details"),
    },
    {
      icon: <Phone className="h-5 w-5 text-white" />,
      title: t("contactSection.contactInfo.phone.title"),
      details: t("contactSection.contactInfo.phone.details"),
    },
    {
      icon: <Instagram className="h-5 w-5 text-white" />,
      title: t("contactSection.contactInfo.instagram.title"),
      details: (
        <a
          href={t("contactSection.contactInfo.instagram.link")}
          target="_blank" // 새 창에서 열기
          rel="noopener noreferrer" // 안상 새 창 열 때 권장
          className="hover:underline"
        >
          {t("contactSection.contactInfo.instagram.details")}
        </a>
      ),
    },
  ];

  return (
    <section id="contact" className="py-24 px-6 md:px-12">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-3xl md:text-5xl font-light mb-6">
              {t("contactSection.title")}
            </h2>
            <p className="text-gray-500 text-lg mb-8">
              {t("contactSection.subtitle")}
            </p>

            <div className="space-y-6">
              {contactInfo.map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.1 * index }}
                  className="flex items-center"
                >
                  <div className="h-12 w-12 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 flex items-center justify-center mr-4">
                    {item.icon}
                  </div>
                  <div>
                    <h4 className="font-medium">{item.title}</h4>
                    <p className="text-gray-500">{item.details}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="bg-gray-50 p-8 rounded-3xl"
              >
                <h3 className="text-2xl font-medium mb-6">
                  {t("contactSection.formHeading")}
                </h3>

                <div className="space-y-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("contactSection.form.name")}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t("contactSection.form.name")}
                            className="px-4 py-3 rounded-lg border"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("contactSection.form.email")}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t("contactSection.form.email")}
                            type="email"
                            className="px-4 py-3 rounded-lg border"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t("contactSection.form.message")}
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder={t("contactSection.form.message")}
                            className="px-4 py-3 rounded-lg border"
                            rows={4}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full px-6 py-4 rounded-lg bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:opacity-90 hover:scale-105 transition-all duration-200"
                  >
                    {isSubmitting
                      ? "Connecting..."
                      : t("contactSection.form.send")}
                  </Button>
                </div>
              </form>
            </Form>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;

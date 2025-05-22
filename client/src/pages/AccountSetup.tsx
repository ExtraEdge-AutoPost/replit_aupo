import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { FloatingButton } from "@/components/ui/floating-button";
import { useZustandStore } from "@/lib/zustandStore";
import { generateCaptionWithCollaborativePrompt } from "@/lib/aiService";
import { extractTagContent } from "@/lib/utils";

interface Caption {
  headLine: string;
  mainContent: string;
  hashTags: string;
}

const AccountSetup = async () => {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation("accountSetup");
  const {
    userInstaAccountId,
    userImages,
    setUserAccountName,
    setUserBusinessName,
    setUserBio,
    setUserCaptions,
  } = useZustandStore();

  const [accountName, setAccountName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [accountBio, setAccountBio] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!accountName.trim()) {
      toast({
        title: t("toast.nameRequired.title"),
        description: t("toast.nameRequired.description"),
        variant: "destructive",
      });
      return;
    }

    if (!businessName.trim()) {
      toast({
        title: t("toast.businessNameRequired.title"),
        description: t("toast.businessNameRequired.description"),
        variant: "destructive",
      });
      return;
    }

    if (!accountBio.trim()) {
      toast({
        title: t("toast.bioRequired.title"),
        description: t("toast.bioRequired.description"),
        variant: "destructive",
      });
      return;
    }

    if (userImages.length === 0) {
      toast({
        title: t("toast.noImages.title"),
        description: t("toast.noImages.description"),
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    if(userInstaAccountId === 0) await generateCaptions();
    else await insertInstagramAccount();
  };

  const insertInstagramAccount = async () => {
    try {
      const response = await fetch(`/api/instagram-accounts/${userInstaAccountId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          accountName,
          businessName,
          bio: accountBio,
        }),
      });
      if(!response.ok) throw new Error(`Failed to create Instagram account: ${response.statusText}`);
      const result = await response.json();
      if(!result.success) throw new Error(`Failed to create Instagram account: ${result.error}`);
      setLocation("/upload-images");
    } catch (error) {
      console.error("Error setting up account:", error);
      toast({
        title: t("toast.error.title"),
        description:
          error instanceof Error ? error.message : t("toast.error.description"),
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const generateCaptions = async () => {
    try {
      setUserAccountName(accountName);
      setUserBusinessName(businessName);
      setUserBio(accountBio);
      let captions: Caption[] = [];
      const BATCH_SIZE = 1;
      for (let i = 0; i < userImages.length; i += BATCH_SIZE) {
        const batch = userImages.slice(i, i + BATCH_SIZE);
        const batchPromises = batch.map(async (image: File) => {
          const imageDescription = image.name
            .split(".")[0]
            .replace(/[_-]/g, " ");
          // Add a small delay to avoid hitting rate limits
          if (i > 0) await new Promise((resolve) => setTimeout(resolve, 1000));
          const caption = await generateCaptionWithCollaborativePrompt(
            imageDescription,
            "instagram",
            accountName,
            accountBio,
            businessName,
          );
          return caption;
        });
        const batchResults = await Promise.all(batchPromises);
        const headline = extractTagContent(
          "headline",
          JSON.stringify(batchResults),
        );
        const maincontent = extractTagContent(
          "main_content",
          JSON.stringify(batchResults),
        );
        const hashtags = extractTagContent(
          "hashtags",
          JSON.stringify(batchResults),
        );
        captions.push({
          headLine: headline.replaceAll(/\\n/g, '\n').trim(),
          mainContent: maincontent.replaceAll(/\\n/g, '\n'),
          hashTags: hashtags.replaceAll(/\\n/g, '\n'),
        });
      }
      setUserCaptions(captions);

      // Redirect to the post preview page
      setTimeout(() => {
        setLocation("/post-preview");
      }, 500);
    } catch (error) {
      console.error("Error setting up account:", error);
      toast({
        title: t("toast.error.title"),
        description:
          error instanceof Error ? error.message : t("toast.error.description"),
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-8 sm:py-12 md:py-16 px-4 sm:px-6 md:px-8 max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full"
      >
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-light text-center mb-2">
          {t("title.prefix")}{" "}
          <span className="bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent font-normal">
            {t("title.highlight")}
          </span>
        </h1>
        <p className="text-gray-500 text-sm sm:text-base text-center mb-6 md:mb-8">
          {t("subtitle")}
        </p>

        {userImages.length > 0 ? (
          <>
            <div className="text-center text-sm sm:text-base mb-6 md:mb-8">
              <p className="text-gray-600">
                {t("uploadStatus", { count: userImages.length })}
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-4 sm:space-y-5 md:space-y-6 max-w-xl mx-auto"
            >
              <div>
                <label
                  htmlFor="accountName"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  {t("form.accountName.label")}
                </label>
                <Input
                  id="accountName"
                  placeholder={t("form.accountName.placeholder")}
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full h-10 md:h-11 text-sm md:text-base"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="businessName"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  {t("form.businessName.label", "Business Name")}
                </label>
                <Input
                  id="businessName"
                  placeholder={t(
                    "form.businessName.placeholder",
                    "Enter your business name",
                  )}
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full h-10 md:h-11 text-sm md:text-base"
                />
              </div>

              <div>
                <label
                  htmlFor="accountBio"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  {t("form.bio.label")}
                </label>
                <Textarea
                  id="accountBio"
                  placeholder={t("form.bio.placeholder")}
                  value={accountBio}
                  onChange={(e) => setAccountBio(e.target.value)}
                  className="w-full min-h-[80px] sm:min-h-[100px] text-sm md:text-base"
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-12 sm:h-14 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:opacity-90 text-sm md:text-base mt-4"
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    {t("form.button.loading")}
                  </span>
                ) : (
                  t("form.button.default")
                )}
              </Button>
            </form>
          </>
        ) : (
          <div className="text-center py-8 sm:py-10">
            <p className="text-gray-500 text-sm md:text-base mb-4">
              {t("noImages")}
            </p>
            <Button
              onClick={() => setLocation("/")}
              className="px-5 sm:px-6 py-2 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:opacity-90 text-sm md:text-base"
            >
              {t("backButton")}
            </Button>
          </div>
        )}
      </motion.div>
      <FloatingButton />
    </section>
  );
};

export default AccountSetup;

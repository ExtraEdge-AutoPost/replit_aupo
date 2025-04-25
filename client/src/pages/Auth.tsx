import { useState } from "react";
import { useLocation } from "wouter";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/context/AuthContext";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, provider, getGoogleProvider } from "./Firebase";

// Define schemas for form validation
const loginSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
});

const signupSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address" }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
});

export default function Auth() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useTranslation('auth');
  const [isLoading, setIsLoading] = useState(false);
  const { login, user } = useAuth();

  // Get the return URL from query parameters
  const searchParams = new URLSearchParams(window.location.search);
  const returnUrl = searchParams.get("returnUrl") || "/";

  // Initialize forms
  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const signupForm = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // Function to transfer posts from sessionStorage to user's account
  const transferUnsavedPosts = async (userId: number | undefined) => {
    if (!userId) {
      console.error("Cannot transfer posts: User ID is missing.");
      return;
    }
    try {
      // Check if there are uploaded images in sessionStorage
      const uploadedImagesStr = sessionStorage.getItem("uploadedImages");
      if (!uploadedImagesStr) return;

      const uploadedImages = JSON.parse(uploadedImagesStr);
      if (
        !uploadedImages ||
        !Array.isArray(uploadedImages) ||
        uploadedImages.length === 0
      )
        return;

      // Create a request to save these as draft posts for the user
      const response = await fetch("/api/draft-posts/batch", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          posts: uploadedImages.map((image: any) => ({
            imageUrl: image.url,
            caption: "",
            hashtags: "",
          })),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        console.log(`Transferred ${data.posts.length} posts to user account`);

        // Clear the session storage since posts are now in the database
        sessionStorage.removeItem("uploadedImages");

        if (data.posts.length > 0) {
          toast({
            title: "Your Creations Saved",
            description: `We've safeguarded ${data.posts.length} of your creative works. Your inspiration is valuable to us!`,
          });
        }
      } else {
        console.error("Failed to transfer posts");
      }
    } catch (error) {
      console.error("Error transferring posts:", error);
    }
  };

  // Handle login submission using context login
  const onLoginSubmit = async (values: z.infer<typeof loginSchema>) => {
    setIsLoading(true);
    try {
      const loginSuccess = await login(values);
      
      if (loginSuccess) {
        toast({
          title: t('toast.loginSuccess.title'),
          description: t('toast.loginSuccess.description'),
        });
        setLocation(returnUrl);
      } else {
        toast({
          title: t('toast.loginError.title'),
          description: t('toast.loginError.description'),
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Login form submission error:", error);
      toast({
        title: t('toast.loginError.title'),
        description: error instanceof Error ? error.message : t('toast.loginError.description'),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle signup submission - Needs adjustment based on whether signup logs in
  const onSignupSubmit = async (values: z.infer<typeof signupSchema>) => {
    setIsLoading(true);
    try {
      // Call the signup API endpoint directly first
      const response = await fetch("/api/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });

      const data = await response.json(); // Always parse the response

      if (response.ok && data.success) {
        toast({
          title: t('toast.signupSuccess.title'),
          description: t('toast.signupSuccess.description') + " Please log in.", // Inform user to log in
        });
        // Optionally switch to login tab or clear signup form
        signupForm.reset(); 
        // You might want to automatically switch the tab here:
        // document.querySelector('button[data-state="inactive"][value="login"]')?.click();
      } else {
        // Throw error with message from backend if available
        throw new Error(data.error || "Signup failed");
      }
    } catch (error) {
      console.error("Signup error:", error);
      toast({
        title: t('toast.signupError.title'),
        description: error instanceof Error ? error.message : t('toast.signupError.description'),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!auth) {
      console.error("Firebase authentication is not initialized");
      toast({
        title: t('toast.googleError.title'),
        description: t('toast.googleError.description'),
        variant: "destructive",
      });
      return;
    }

    try {
      const googleProvider = provider || getGoogleProvider();
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      sessionStorage.setItem("userInfo", JSON.stringify(user));
      setLocation("/post-preview");
    } catch (error: any) {
      console.error("Google login failed:", error);
      
      let errorMessage = t('toast.googleError.description');
      
      if (error?.code === 'auth/popup-closed-by-user') {
        errorMessage = t('toast.googleError.popupClosed');
      } else if (error?.code === 'auth/popup-blocked') {
        errorMessage = t('toast.googleError.popupBlocked');
      } else if (error?.code === 'auth/cancelled-popup-request') {
        errorMessage = t('toast.googleError.cancelled');
      } else if (error?.code === 'auth/unauthorized-domain') {
        errorMessage = t('toast.googleError.unauthorized');
      }
      
      toast({
        title: t('toast.googleError.title'),
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="container max-w-md mx-auto px-4 py-8">
      <Card className="w-full">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">
            {t('welcome.title')}
          </CardTitle>
          <CardDescription>
            {t('welcome.subtitle')}
          </CardDescription>
        </CardHeader>
        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">{t('tabs.login')}</TabsTrigger>
            <TabsTrigger value="signup">{t('tabs.signup')}</TabsTrigger>
          </TabsList>

          {/* Login Form */}
          <TabsContent value="login">
            <CardContent className="pt-6">
              <Form {...loginForm}>
                <form
                  onSubmit={loginForm.handleSubmit(onLoginSubmit)}
                  className="space-y-4"
                >
                  <FormField
                    control={loginForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('form.email')}</FormLabel>
                        <FormControl>
                          <Input placeholder={t('form.emailPlaceholder')} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={loginForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('form.password')}</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder={t('form.passwordPlaceholder')}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? (
                      <span className="flex items-center justify-center">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                        {t('loading.login')}
                      </span>
                    ) : (
                      t('buttons.login')
                    )}
                  </Button>

                  <Button
                    type="button"
                    onClick={handleGoogleLogin}
                    className="w-full mt-2 gap-2"
                    variant="outline"
                    disabled={isLoading}
                  >
                    <img
                      src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                      alt="Google Logo"
                      className="w-5 h-5"
                    />
                    {t('buttons.google')}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </TabsContent>

          {/* Signup Form */}
          <TabsContent value="signup">
            <CardContent className="pt-6">
              <Form {...signupForm}>
                <form
                  onSubmit={signupForm.handleSubmit(onSignupSubmit)}
                  className="space-y-4"
                >
                  <FormField
                    control={signupForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('form.email')}</FormLabel>
                        <FormControl>
                          <Input placeholder={t('form.emailPlaceholder')} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={signupForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('form.password')}</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder={t('form.passwordPlaceholder')}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? (
                      <span className="flex items-center justify-center">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                        {t('loading.signup')}
                      </span>
                    ) : (
                      t('buttons.signup')
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </TabsContent>
        </Tabs>
        <CardFooter className="flex justify-center text-center text-sm text-gray-500 pt-2">
          <p>{t('terms')}</p>
        </CardFooter>
      </Card>

      <div className="flex justify-center mt-4">
        <Button
          variant="ghost"
          onClick={() => setLocation("/")}
          className="text-sm"
        >
          {t('buttons.backToHome')}
        </Button>
      </div>
    </div>
  );
}

import { useState } from "react";
import { useLocation } from "wouter";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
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
  const [isLoading, setIsLoading] = useState(false);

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
  const transferUnsavedPosts = async (userId: number) => {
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

  // Handle login submission
  const onLoginSubmit = async (values: z.infer<typeof loginSchema>) => {
    setIsLoading(true);
    try {
      // Make API call to log in
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });

      if (response.ok) {
        const data = await response.json();
        // Store user info in session storage
        sessionStorage.setItem("userInfo", JSON.stringify(data.user));

        // Transfer any unsaved posts to the user's account
        await transferUnsavedPosts(data.user.id);

        toast({
          title: "Welcome Back, Creator!",
          description:
            "We've missed your creative energy. Ready to express yourself?",
        });

        // Redirect back to the original page
        setLocation(returnUrl);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Login failed");
      }
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "We Couldn't Log You In",
        description:
          error instanceof Error
            ? error.message
            : "Let's double-check your credentials and try once more. We're here to help you reconnect!",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle signup submission
  const onSignupSubmit = async (values: z.infer<typeof signupSchema>) => {
    setIsLoading(true);
    try {
      // Make API call to sign up
      const response = await fetch("/api/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: values.email,
          password: values.password,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        // Store user info in session storage
        sessionStorage.setItem("userInfo", JSON.stringify(data.user));

        // Transfer any unsaved posts to the new user's account
        await transferUnsavedPosts(data.user.id);

        toast({
          title: "Welcome to Your Creative Freedom!",
          description:
            "Your journey of authentic expression begins now. We're excited to see what you'll create!",
        });

        // Redirect back to the original page
        setLocation(returnUrl);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Signup failed");
      }
    } catch (error) {
      console.error("Signup error:", error);
      toast({
        title: "A Small Hurdle on Your Path",
        description:
          error instanceof Error
            ? error.message
            : "It seems this email might already be on a creative journey with us. Try another, and let's get you started!",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async () => {
    // Check if Firebase auth is initialized
    if (!auth) {
      console.error("Firebase authentication is not initialized");
      toast({
        title: "Authentication Error",
        description: "Firebase authentication is not initialized. Please check your Firebase configuration.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Use the existing provider if available, otherwise create a new one
      const googleProvider = provider || getGoogleProvider();
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      // Save user info to session storage
      sessionStorage.setItem("userInfo", JSON.stringify(user));

      // Redirect to post preview page
      setLocation("/post-preview");
    } catch (error: any) { // Type error as any to access properties
      console.error("Google login failed:", error);
      
      // Handle specific Firebase auth errors
      let errorMessage = "We couldn't sign you in. Please try again.";
      
      if (error?.code === 'auth/popup-closed-by-user') {
        errorMessage = "You closed the login window. Please try again.";
      } else if (error?.code === 'auth/popup-blocked') {
        errorMessage = "Pop-up was blocked by your browser. Please allow pop-ups for this site.";
      } else if (error?.code === 'auth/cancelled-popup-request') {
        errorMessage = "The authentication request was cancelled. Please try again.";
      } else if (error?.code === 'auth/unauthorized-domain') {
        errorMessage = "This domain is not authorized for OAuth operations. Please contact support.";
      }
      
      toast({
        title: "Google Login Failed",
        description: error instanceof Error ? errorMessage : "Something went wrong. Please try again!",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="container max-w-md mx-auto px-4 py-8">
      <Card className="w-full">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">
            Welcome to Your Creative Journey
          </CardTitle>
          <CardDescription>
            Join our community of creators and reclaim your time and
            authenticity
          </CardDescription>
        </CardHeader>
        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Welcome Back</TabsTrigger>
            <TabsTrigger value="signup">Join Our Community</TabsTrigger>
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
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input placeholder="email@example.com" {...field} />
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
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder="••••••"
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
                        Logging in...
                      </span>
                    ) : (
                      "Continue Your Journey"
                    )}
                  </Button>

                  <Button
                    type="button"
                    onClick={handleLogin}
                    className="w-full mt-2 gap-2"
                    variant="outline"
                    disabled={isLoading}
                  >
                    <img
                      src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                      alt="Google Logo"
                      className="w-5 h-5"
                    />
                    Continue with Google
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
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input placeholder="email@example.com" {...field} />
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
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder="••••••"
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
                        Signing up...
                      </span>
                    ) : (
                      "Start Creating Today"
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </TabsContent>
        </Tabs>
        <CardFooter className="flex justify-center text-center text-sm text-gray-500 pt-2">
          <p>
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </CardFooter>
      </Card>

      <div className="flex justify-center mt-4">
        <Button
          variant="ghost"
          onClick={() => setLocation("/")}
          className="text-sm"
        >
          Back to Home
        </Button>
      </div>
    </div>
  );
}

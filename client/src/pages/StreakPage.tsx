import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { StreakDisplay } from "@/components/StreakDisplay";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowLeft, Home } from "lucide-react";
import { getQueryFn } from "@/lib/queryClient";

interface User {
  id: number;
  username: string;
}

export default function StreakPage() {
  const { userId } = useParams<{ userId: string }>();
  const parsedUserId = parseInt(userId, 10);
  
  // Fetch basic user info
  const { data: userData, isLoading: userLoading } = useQuery({
    queryKey: ['/api/user', parsedUserId],
    queryFn: getQueryFn<{ user: User }>(),
    enabled: !isNaN(parsedUserId)
  });
  
  return (
    <div className="container mx-auto py-8 max-w-3xl">
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Link href="/">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Your Streak Progress</h1>
        </div>
        <Link href="/">
          <Button variant="outline" size="sm" className="flex items-center gap-2">
            <Home className="h-4 w-4" />
            Home
          </Button>
        </Link>
      </header>
      
      {isNaN(parsedUserId) ? (
        <div className="text-center py-12">
          <h2 className="text-xl font-medium mb-4">Invalid User ID</h2>
          <p className="text-muted-foreground mb-6">
            Sorry, we couldn't find the streak information you're looking for.
          </p>
          <Link href="/">
            <Button>
              Return Home
            </Button>
          </Link>
        </div>
      ) : (
        <StreakDisplay userId={parsedUserId} />
      )}
    </div>
  );
}
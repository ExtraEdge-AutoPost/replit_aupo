import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { getQueryFn, queryClient } from "@/lib/queryClient";
import { ChevronRight, Award, Star, Calendar, Trophy, Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Define types for our streak data
interface StreakReward {
  id: number;
  name: string;
  description: string;
  streakRequired: number;
  type: "background" | "filter" | "badge" | "theme";
  asset: string | null;
}

interface UserReward {
  id: number;
  rewardId: number;
  isActive: boolean;
  unlockedAt: string;
}

interface StreakData {
  success: boolean;
  user: {
    id: number;
    username: string;
    currentStreak: number;
    longestStreak: number;
    totalRewards: number;
  };
  rewards: UserReward[];
  availableRewards: StreakReward[];
}

export function StreakDisplay({ userId }: { userId: number }) {
  const { toast } = useToast();

  // Fetch streak data
  const { data, isLoading, error } = useQuery({
    queryKey: ['/api/streak', userId],
    queryFn: getQueryFn<StreakData>(),
    enabled: !!userId
  });

  // Handle activating a reward
  const activateReward = async (rewardId: number) => {
    try {
      const response = await fetch(`/api/user-rewards/${rewardId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ isActive: true })
      });

      if (!response.ok) {
        throw new Error('Failed to activate reward');
      }

      // Invalidate the streak query to refresh the data
      queryClient.invalidateQueries({ queryKey: ['/api/streak', userId] });
      
      toast({
        title: "Reward Activated!",
        description: "Your reward has been activated successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to activate the reward. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-8 w-48" />
        <div className="flex items-center space-x-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  // Error state
  if (error || !data) {
    return (
      <div className="p-4 text-center">
        <p className="text-red-500">Failed to load streak information</p>
        <button 
          onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/streak', userId] })}
          className="mt-2 px-4 py-2 bg-primary text-primary-foreground rounded-md"
        >
          Retry
        </button>
      </div>
    );
  }

  const { user, rewards, availableRewards } = data;
  const nextReward = availableRewards
    .filter(reward => !rewards.some(r => r.rewardId === reward.id))
    .sort((a, b) => a.streakRequired - b.streakRequired)[0];

  const progressToNextReward = nextReward 
    ? (user.currentStreak / nextReward.streakRequired) * 100 
    : 100;

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Your Streak</h2>
        {user.totalRewards > 0 && (
          <Badge variant="outline" className="flex items-center gap-1">
            <Trophy className="h-3 w-3" />
            {user.totalRewards} Rewards
          </Badge>
        )}
      </div>
      
      <Card>
        <CardHeader className="pb-2">
          <div className="flex justify-between items-center">
            <CardTitle className="text-xl">Current Streak</CardTitle>
            <div className="flex items-center space-x-1 text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span className="text-sm">{new Date().toLocaleDateString()}</span>
            </div>
          </div>
          <CardDescription>Keep posting to maintain your streak!</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="bg-primary/10 text-primary rounded-full p-4 flex items-center justify-center">
              <Star className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-3xl font-bold">{user.currentStreak} days</h3>
              <p className="text-sm text-muted-foreground">
                Longest streak: {user.longestStreak} days
              </p>
            </div>
          </div>
          
          {nextReward && (
            <div className="mt-6 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Next reward in {nextReward.streakRequired - user.currentStreak} days</span>
                <span>{user.currentStreak}/{nextReward.streakRequired} days</span>
              </div>
              <Progress value={progressToNextReward} className="h-2" />
              <p className="text-sm text-muted-foreground">{nextReward.name}: {nextReward.description}</p>
            </div>
          )}
        </CardContent>
      </Card>
      
      {rewards.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Your Rewards
            </CardTitle>
            <CardDescription>
              Rewards you've unlocked through your posting streak
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {rewards.map((userReward) => {
                const rewardDetails = availableRewards.find(r => r.id === userReward.rewardId);
                if (!rewardDetails) return null;
                
                return (
                  <div 
                    key={userReward.id} 
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      userReward.isActive ? 'bg-primary/5 border-primary/20' : 'bg-background border-border'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-md ${
                        userReward.isActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                      }`}>
                        {rewardDetails.type === 'badge' && <Trophy className="h-5 w-5" />}
                        {rewardDetails.type === 'filter' && <Star className="h-5 w-5" />}
                        {rewardDetails.type === 'background' && <Info className="h-5 w-5" />}
                        {rewardDetails.type === 'theme' && <Calendar className="h-5 w-5" />}
                      </div>
                      <div>
                        <h4 className="font-medium">{rewardDetails.name}</h4>
                        <p className="text-sm text-muted-foreground">{rewardDetails.description}</p>
                      </div>
                    </div>
                    
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => !userReward.isActive && activateReward(userReward.id)}
                            className={`p-2 rounded-full ${
                              userReward.isActive 
                                ? 'bg-primary/10 text-primary cursor-default' 
                                : 'bg-muted hover:bg-primary/20 text-foreground hover:text-primary'
                            }`}
                            disabled={userReward.isActive}
                          >
                            {userReward.isActive ? (
                              <Trophy className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          {userReward.isActive ? 'Currently Active' : 'Activate Reward'}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                );
              })}
            </div>
          </CardContent>
          <CardFooter className="text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Info className="h-4 w-4" />
              <span>Unlocked on {new Date(rewards[0].unlockedAt).toLocaleDateString()}</span>
            </div>
          </CardFooter>
        </Card>
      )}
      
      {availableRewards.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5" />
              Available Rewards
            </CardTitle>
            <CardDescription>
              Keep your posting streak to unlock these rewards
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {availableRewards
                .filter(reward => !rewards.some(r => r.rewardId === reward.id))
                .sort((a, b) => a.streakRequired - b.streakRequired)
                .map((reward) => (
                  <div 
                    key={reward.id} 
                    className="flex items-center justify-between p-3 rounded-lg border border-border"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-md bg-muted text-muted-foreground">
                        {reward.type === 'badge' && <Trophy className="h-5 w-5" />}
                        {reward.type === 'filter' && <Star className="h-5 w-5" />}
                        {reward.type === 'background' && <Info className="h-5 w-5" />}
                        {reward.type === 'theme' && <Calendar className="h-5 w-5" />}
                      </div>
                      <div>
                        <h4 className="font-medium">{reward.name}</h4>
                        <p className="text-sm text-muted-foreground">{reward.description}</p>
                      </div>
                    </div>
                    
                    <Badge variant="outline">
                      {reward.streakRequired} day streak
                    </Badge>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
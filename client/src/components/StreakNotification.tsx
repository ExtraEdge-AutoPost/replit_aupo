import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getQueryFn, queryClient } from "@/lib/queryClient";
import { Award, Trophy, Star, X, ChevronRight } from "lucide-react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

interface UserReward {
  id: number;
  rewardId: number;
  isActive: boolean;
  unlockedAt: string;
}

interface StreakReward {
  id: number;
  name: string;
  description: string;
  streakRequired: number;
  type: "background" | "filter" | "badge" | "theme";
  asset: string | null;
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

interface StreakNotificationProps {
  userId: number;
  showStreakUpdate: boolean;
  showRewardUnlock: boolean;
  onClose: () => void;
}

export function StreakNotification({ 
  userId, 
  showStreakUpdate, 
  showRewardUnlock, 
  onClose 
}: StreakNotificationProps) {
  const [open, setOpen] = useState(false);
  const [showRewards, setShowRewards] = useState(false);
  const { toast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['/api/streak', userId],
    queryFn: getQueryFn<StreakData>(),
    enabled: !!userId && (showStreakUpdate || showRewardUnlock)
  });

  useEffect(() => {
    if (showStreakUpdate || showRewardUnlock) {
      setOpen(true);
    }
  }, [showStreakUpdate, showRewardUnlock]);

  const handleClose = () => {
    setOpen(false);
    setShowRewards(false);
    onClose();
  };

  // Find today's unlocked rewards
  const todayRewards = data?.rewards?.filter(reward => 
    new Date(reward.unlockedAt).toDateString() === new Date().toDateString()
  ) || [];

  // Get the details of today's rewards
  const todayRewardDetails = todayRewards.map(reward => 
    data?.availableRewards.find(r => r.id === reward.rewardId)
  ).filter(Boolean) as StreakReward[];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          {!showRewards ? (
            <>
              <DialogTitle className="flex items-center gap-2">
                {showRewardUnlock ? (
                  <>
                    <Award className="h-5 w-5 text-primary" />
                    New Reward Unlocked!
                  </>
                ) : (
                  <>
                    <Star className="h-5 w-5 text-primary" />
                    Streak Updated!
                  </>
                )}
              </DialogTitle>
              <DialogDescription>
                {showStreakUpdate && data && (
                  <div className="py-4">
                    <div className="flex items-center justify-center gap-2 mb-4">
                      <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <Star className="h-8 w-8 text-primary" />
                      </div>
                    </div>
                    <div className="text-center mb-4">
                      <h3 className="text-xl font-bold">
                        {data.user.currentStreak} Day Streak!
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {data.user.currentStreak > 1 
                          ? `You've maintained your streak for ${data.user.currentStreak} days in a row!` 
                          : "You've started a new streak! Keep posting to earn rewards."}
                      </p>
                    </div>
                    
                    {data.user.currentStreak > data.user.longestStreak - 1 && (
                      <div className="bg-primary/10 p-3 rounded-lg text-center mb-4">
                        <Badge className="mb-1">New Record!</Badge>
                        <p className="text-sm">This is your longest streak ever!</p>
                      </div>
                    )}
                  </div>
                )}
                
                {showRewardUnlock && todayRewardDetails.length > 0 && (
                  <div className="py-4">
                    <div className="flex items-center justify-center gap-2 mb-4">
                      <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <Trophy className="h-8 w-8 text-primary" />
                      </div>
                    </div>
                    <div className="text-center mb-4">
                      <h3 className="text-xl font-bold">
                        New Reward{todayRewardDetails.length > 1 ? "s" : ""} Unlocked!
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        You've earned {todayRewardDetails.length} new reward{todayRewardDetails.length > 1 ? "s" : ""} for your streak!
                      </p>
                    </div>
                    
                    <button
                      className="w-full py-2 px-4 bg-primary/10 text-primary rounded-lg flex items-center justify-between hover:bg-primary/20 transition-colors"
                      onClick={() => setShowRewards(true)}
                    >
                      <span>View Your Rewards</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </DialogDescription>
            </>
          ) : (
            <>
              <DialogTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" />
                Your New Rewards
              </DialogTitle>
              <DialogDescription>
                Check out what you've unlocked!
              </DialogDescription>
            </>
          )}
        </DialogHeader>

        {showRewards && (
          <div className="space-y-4 py-4">
            {todayRewardDetails.map((reward) => (
              <div 
                key={reward.id} 
                className="flex items-start gap-3 p-3 rounded-lg border border-border"
              >
                <div className="p-2 rounded-md bg-primary/10 text-primary">
                  {reward.type === 'badge' && <Trophy className="h-5 w-5" />}
                  {reward.type === 'filter' && <Star className="h-5 w-5" />}
                  {reward.type === 'background' && <Award className="h-5 w-5" />}
                  {reward.type === 'theme' && <Award className="h-5 w-5" />}
                </div>
                <div className="flex-1">
                  <h4 className="font-medium">{reward.name}</h4>
                  <p className="text-sm text-muted-foreground">{reward.description}</p>
                  <Badge variant="outline" className="mt-2">
                    {reward.type} reward
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}

        <DialogFooter className="sm:justify-between flex flex-row">
          {!showRewards ? (
            <div className="flex gap-2 w-full">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={handleClose}
              >
                Close
              </Button>
              <Link href={`/streak/${userId}`}>
                <Button className="flex-1" onClick={() => {
                  toast({
                    title: "Streak Page",
                    description: "Here you can view all your streak details and rewards."
                  });
                  handleClose();
                }}>
                  View Streak
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex gap-2 w-full">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setShowRewards(false)}
              >
                Back
              </Button>
              <Button className="flex-1" onClick={handleClose}>
                Got it
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
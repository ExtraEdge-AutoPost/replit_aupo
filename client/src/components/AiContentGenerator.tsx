import React, { useState } from 'react';
import { generateCaption, generateHashtags, generateContentIdeas } from '../lib/aiService';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

export default function AiContentGenerator() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('caption');
  
  // Caption generation state
  const [imageContext, setImageContext] = useState('');
  const [toneStyle, setToneStyle] = useState('casual');
  const [targetPlatform, setTargetPlatform] = useState('Instagram');
  const [additionalContext, setAdditionalContext] = useState('');
  const [generatedCaption, setGeneratedCaption] = useState('');
  const [generatingCaption, setGeneratingCaption] = useState(false);
  
  // Hashtag generation state
  const [hashtagTopic, setHashtagTopic] = useState('');
  const [hashtagCount, setHashtagCount] = useState(10);
  const [generatedHashtags, setGeneratedHashtags] = useState<string[]>([]);
  const [generatingHashtags, setGeneratingHashtags] = useState(false);
  
  // Content ideas generation state
  const [contentNiche, setContentNiche] = useState('');
  const [ideaCount, setIdeaCount] = useState(5);
  const [generatedIdeas, setGeneratedIdeas] = useState<string[]>([]);
  const [generatingIdeas, setGeneratingIdeas] = useState(false);

  // Handle caption generation
  const handleGenerateCaption = async () => {
    if (!imageContext) {
      toast({
        title: 'Missing information',
        description: 'Please provide an image description',
        variant: 'destructive'
      });
      return;
    }

    try {
      setGeneratingCaption(true);
      const caption = await generateCaption(
        imageContext,
        toneStyle,
        targetPlatform,
        additionalContext
      );
      setGeneratedCaption(caption);
      toast({
        title: 'Caption generated',
        description: 'Your AI-powered caption has been created!',
      });
    } catch (error) {
      toast({
        title: 'Generation failed',
        description: 'Failed to generate caption. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setGeneratingCaption(false);
    }
  };

  // Handle hashtag generation
  const handleGenerateHashtags = async () => {
    if (!hashtagTopic) {
      toast({
        title: 'Missing information',
        description: 'Please provide a topic for hashtag generation',
        variant: 'destructive'
      });
      return;
    }

    try {
      setGeneratingHashtags(true);
      const hashtags = await generateHashtags(hashtagTopic, hashtagCount);
      setGeneratedHashtags(hashtags);
      toast({
        title: 'Hashtags generated',
        description: `Generated ${hashtags.length} hashtags for your content`,
      });
    } catch (error) {
      toast({
        title: 'Generation failed',
        description: 'Failed to generate hashtags. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setGeneratingHashtags(false);
    }
  };

  // Handle content ideas generation
  const handleGenerateIdeas = async () => {
    if (!contentNiche) {
      toast({
        title: 'Missing information',
        description: 'Please provide a niche or industry for content ideas',
        variant: 'destructive'
      });
      return;
    }

    try {
      setGeneratingIdeas(true);
      const ideas = await generateContentIdeas(contentNiche, ideaCount);
      setGeneratedIdeas(ideas);
      toast({
        title: 'Content ideas generated',
        description: `Generated ${ideas.length} content ideas for your niche`,
      });
    } catch (error) {
      toast({
        title: 'Generation failed',
        description: 'Failed to generate content ideas. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setGeneratingIdeas(false);
    }
  };

  // Copy generated content to clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied to clipboard',
      description: 'Content has been copied to your clipboard',
    });
  };

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl">AI Content Generator</CardTitle>
        <CardDescription>
          Generate creative content for your social media posts using Google's Gemini AI
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="caption" value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="caption">Caption Generator</TabsTrigger>
            <TabsTrigger value="hashtags">Hashtag Generator</TabsTrigger>
            <TabsTrigger value="ideas">Content Ideas</TabsTrigger>
          </TabsList>

          {/* Caption Generator Tab */}
          <TabsContent value="caption" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="imageContext">Image Description</Label>
              <Textarea 
                id="imageContext" 
                placeholder="Describe your image or content (e.g., A sunset over the beach with palm trees)" 
                value={imageContext}
                onChange={(e) => setImageContext(e.target.value)}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="toneStyle">Tone/Style</Label>
                <Select value={toneStyle} onValueChange={setToneStyle}>
                  <SelectTrigger id="toneStyle">
                    <SelectValue placeholder="Select tone" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="casual">Casual</SelectItem>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="humorous">Humorous</SelectItem>
                    <SelectItem value="inspirational">Inspirational</SelectItem>
                    <SelectItem value="educational">Educational</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="targetPlatform">Target Platform</Label>
                <Select value={targetPlatform} onValueChange={setTargetPlatform}>
                  <SelectTrigger id="targetPlatform">
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Instagram">Instagram</SelectItem>
                    <SelectItem value="Twitter">Twitter</SelectItem>
                    <SelectItem value="Facebook">Facebook</SelectItem>
                    <SelectItem value="LinkedIn">LinkedIn</SelectItem>
                    <SelectItem value="TikTok">TikTok</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="additionalContext">Additional Context (Optional)</Label>
              <Textarea 
                id="additionalContext" 
                placeholder="Add any additional context that might help generate better captions" 
                value={additionalContext}
                onChange={(e) => setAdditionalContext(e.target.value)}
              />
            </div>
            
            <Button 
              className="w-full" 
              onClick={handleGenerateCaption}
              disabled={generatingCaption || !imageContext}
            >
              {generatingCaption ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating Caption...
                </>
              ) : "Generate Caption"}
            </Button>
            
            {generatedCaption && (
              <div className="mt-4 p-4 border rounded-md bg-muted">
                <div className="flex justify-between items-start mb-2">
                  <Label className="text-sm font-medium">Generated Caption:</Label>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => copyToClipboard(generatedCaption)}
                  >
                    Copy
                  </Button>
                </div>
                <div className="whitespace-pre-wrap text-sm">{generatedCaption}</div>
              </div>
            )}
          </TabsContent>

          {/* Hashtag Generator Tab */}
          <TabsContent value="hashtags" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="hashtagTopic">Topic</Label>
              <Input 
                id="hashtagTopic" 
                placeholder="Enter a topic for hashtag generation (e.g., fitness, travel, food)" 
                value={hashtagTopic}
                onChange={(e) => setHashtagTopic(e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="hashtagCount">Number of Hashtags</Label>
              <Input 
                id="hashtagCount" 
                type="number" 
                min={5} 
                max={30} 
                value={hashtagCount}
                onChange={(e) => setHashtagCount(parseInt(e.target.value) || 10)}
              />
            </div>
            
            <Button 
              className="w-full" 
              onClick={handleGenerateHashtags}
              disabled={generatingHashtags || !hashtagTopic}
            >
              {generatingHashtags ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating Hashtags...
                </>
              ) : "Generate Hashtags"}
            </Button>
            
            {generatedHashtags.length > 0 && (
              <div className="mt-4 p-4 border rounded-md bg-muted">
                <div className="flex justify-between items-start mb-2">
                  <Label className="text-sm font-medium">Generated Hashtags:</Label>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => copyToClipboard(generatedHashtags.join(' '))}
                  >
                    Copy All
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {generatedHashtags.map((tag, index) => (
                    <div 
                      key={index} 
                      className="bg-primary/10 text-primary px-2 py-1 rounded-md text-sm"
                    >
                      {tag}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Content Ideas Tab */}
          <TabsContent value="ideas" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="contentNiche">Niche/Industry</Label>
              <Input 
                id="contentNiche" 
                placeholder="Enter your content niche (e.g., health coaching, tech reviews, fashion)" 
                value={contentNiche}
                onChange={(e) => setContentNiche(e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="ideaCount">Number of Ideas</Label>
              <Input 
                id="ideaCount" 
                type="number" 
                min={3} 
                max={10} 
                value={ideaCount}
                onChange={(e) => setIdeaCount(parseInt(e.target.value) || 5)}
              />
            </div>
            
            <Button 
              className="w-full" 
              onClick={handleGenerateIdeas}
              disabled={generatingIdeas || !contentNiche}
            >
              {generatingIdeas ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating Ideas...
                </>
              ) : "Generate Content Ideas"}
            </Button>
            
            {generatedIdeas.length > 0 && (
              <div className="mt-4 space-y-3">
                <div className="flex justify-between items-center">
                  <Label className="text-sm font-medium">Generated Content Ideas:</Label>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => copyToClipboard(generatedIdeas.join('\n\n'))}
                  >
                    Copy All
                  </Button>
                </div>
                
                {generatedIdeas.map((idea, index) => (
                  <Card key={index} className="bg-muted">
                    <CardContent className="pt-4">
                      <div className="whitespace-pre-wrap text-sm">{idea}</div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
      <CardFooter className="flex justify-center text-sm text-muted-foreground">
        Powered by Google Gemini AI - Get creative content recommendations
      </CardFooter>
    </Card>
  );
}
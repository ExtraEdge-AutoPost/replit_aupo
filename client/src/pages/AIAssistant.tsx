import React from 'react';
import AiContentGenerator from '@/components/AiContentGenerator';
import { useDocumentTitle } from '@/hooks/use-document-title';

export default function AIAssistant() {
  useDocumentTitle('AI Content Assistant');

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold text-center mb-8">AI Content Assistant</h1>
      <div className="max-w-4xl mx-auto">
        <p className="text-center text-muted-foreground mb-8">
          Use the power of Google's Gemini AI to generate captions, hashtags, and content ideas for your social media posts.
        </p>
        <AiContentGenerator />
      </div>
    </div>
  );
}
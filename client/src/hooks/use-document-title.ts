import { useEffect } from 'react';

/**
 * Hook to set the document title
 * @param title The title to set for the document
 * @param suffix Optional suffix to append to the title (defaults to "- Instagram Post Scheduler")
 */
export function useDocumentTitle(title: string, suffix: string = "- Instagram Post Scheduler") {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = title + (suffix ? ` ${suffix}` : '');
    
    return () => {
      document.title = prevTitle;
    };
  }, [title, suffix]);
}
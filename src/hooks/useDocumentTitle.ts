import { useEffect } from 'react';

const APP_TITLE = 'Odisha Explorer AI — Smart Odisha Travel Planner';

export function useDocumentTitle(pageTitle?: string): void {
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} | ${APP_TITLE}` : APP_TITLE;
  }, [pageTitle]);
}

export type Viewport = { width: number; height: number };
export type CaseFile = {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: 'ui' | 'console' | 'network' | 'a11y' | 'responsive';
  affectedElement?: string;
  targetUrl: string;
  viewport: Viewport;
  reproSteps: string[];
  consoleErrors: { level: 'error' | 'warning'; message: string }[];
  networkFailures: { url: string; method: string; status: number | null; error: string | null }[];
  screenshotPath: string | null;
  timestamp: string;
};

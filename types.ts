// types.ts

export interface ProductAnalysis {
  productName: string;
  description: string;
  keyFeatures: string[];
}

export interface VideoResult {
  script: string;
  videoUrl: string;
}

// Fix: Defined an explicit AIStudio interface to resolve module declaration conflicts.
export interface AIStudio {
  hasSelectedApiKey: () => Promise<boolean>;
  openSelectKey: () => Promise<void>;
}

declare global {
  interface Window {
    aistudio: AIStudio;
  }
}

export enum MediaType {
  VIDEO = 'VIDEO',
  IMAGE = 'IMAGE',
  AUDIO = 'AUDIO',
  TEXT = 'TEXT'
}

export interface Clip {
  id: string;
  type: MediaType;
  src: string;
  name: string;
  duration: number; // in seconds
  startTime: number; // start time on timeline
  offset: number; // start time within the source media
  thumbnail?: string;
  metadata?: any;
}

export interface Track {
  id: string;
  type: MediaType;
  name: string;
  clips: Clip[];
  isMuted?: boolean;
  isHidden?: boolean;
}

export interface Project {
  id: string;
  name: string;
  tracks: Track[];
  duration: number;
}

export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:3';

// Extend Window interface for AI Studio specific methods
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  // The 'aistudio' property is already defined on Window in the environment types
  // (likely as 'readonly aistudio: AIStudio'). We augment the AIStudio interface
  // above to ensure it has the required methods.
}
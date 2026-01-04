export enum AnalysisMode {
  VIDEO = 'VIDEO',
  CODE = 'CODE',
  IMAGE = 'IMAGE'
}

export interface CodeFile {
  name: string;
  content: string;
  size: number;
}

export interface AnalysisPreview {
  appName: string;
  summary: string;
  coreFeatures: string[];
  ignoredNoise: string[];
}

export interface AnalysisResult {
  prompt: string;
  analysis: string;
}

export enum ProcessingStatus {
  IDLE = 'IDLE',
  EXTRACTING_FRAMES = 'EXTRACTING_FRAMES',
  READING_FILES = 'READING_FILES',
  READING_IMAGES = 'READING_IMAGES',
  ANALYZING_PREVIEW = 'ANALYZING_PREVIEW', // New step 1
  PREVIEW_READY = 'PREVIEW_READY',         // New step 1 done
  GENERATING_PROMPT = 'GENERATING_PROMPT', // New step 2
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}
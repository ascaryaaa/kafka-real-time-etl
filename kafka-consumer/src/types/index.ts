export interface MutationEvent {
  id: string;
  rekening: string;
  amount: number;
  description: string;
  timestamp: string;
}

export interface ProjectConfig {
  id: string;
  name: string;
  description: string;
  allowedRekenings: string[];
  enabled: boolean;
  createdAt: string;
}

export interface GlobalSettings {
  kafkaTopic: string;
  consumerGroup: string;
  batchSize: number;
  processingTimeout: number;
}

export interface Config {
  projects: ProjectConfig[];
  globalSettings: GlobalSettings;
}

export interface ProcessingStats {
  totalProcessed: number;
  totalFiltered: number;
  totalPassed: number;
  processingRate: number;
  lastProcessedAt: string;
  byProject: Record<string, {
    processed: number;
    passed: number;
    filterRate: number;
  }>;
}
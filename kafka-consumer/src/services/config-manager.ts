import fs from 'fs';
import path from 'path';
import { Config, ProjectConfig } from '../types';

class ConfigManager {
  private configPath: string;
  private config: Config;
  private watchers: ((config: Config) => void)[] = [];

  constructor() {
    this.configPath = path.join(__dirname, '../config/project-config.json');
    this.loadConfig();
    this.watchConfig();
  }

  private loadConfig() {
    try {
      const configData = fs.readFileSync(this.configPath, 'utf8');
      this.config = JSON.parse(configData);
      console.log('>> Config loaded successfully');
      console.log(`>> Active projects: ${this.config.projects.filter(p => p.enabled).length}`);
    } catch (error) {
      console.error('>> Failed to load config:', error);
      // Default config if file doesn't exist
      this.config = {
        projects: [],
        globalSettings: {
          kafkaTopic: 'source-mutations',
          consumerGroup: 'auto-pipeline-consumer',
          batchSize: 100,
          processingTimeout: 5000
        }
      };
    }
  }

  private watchConfig() {
    // Watch for config file changes for hot-reload
    fs.watchFile(this.configPath, (curr, prev) => {
      console.log('>> Config file changed, reloading...');
      this.loadConfig();
      this.notifyWatchers();
    });
  }

  private notifyWatchers() {
    this.watchers.forEach(callback => {
      try {
        callback(this.config);
      } catch (error) {
        console.error('Error in config watcher callback:', error);
      }
    });
  }

  public getConfig(): Config {
    return this.config;
  }

  public getActiveProjects(): ProjectConfig[] {
    return this.config.projects.filter(project => project.enabled);
  }

  public getProjectById(id: string): ProjectConfig | undefined {
    return this.config.projects.find(project => project.id === id);
  }

  public shouldProcessMutation(rekening: string): ProjectConfig[] {
    return this.getActiveProjects().filter(project => 
      project.allowedRekenings.includes(rekening)
    );
  }

  public addProject(project: ProjectConfig): void {
    this.config.projects.push(project);
    this.saveConfig();
  }

  public updateProject(id: string, updates: Partial<ProjectConfig>): boolean {
    const projectIndex = this.config.projects.findIndex(p => p.id === id);
    if (projectIndex === -1) return false;

    this.config.projects[projectIndex] = {
      ...this.config.projects[projectIndex],
      ...updates
    };
    this.saveConfig();
    return true;
  }

  public removeProject(id: string): boolean {
    const initialLength = this.config.projects.length;
    this.config.projects = this.config.projects.filter(p => p.id !== id);
    
    if (this.config.projects.length < initialLength) {
      this.saveConfig();
      return true;
    }
    return false;
  }

  private saveConfig() {
    try {
      fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2));
      console.log('>> Config saved successfully');
      this.notifyWatchers();
    } catch (error) {
      console.error('>> Failed to save config:', error);
    }
  }

  public onConfigChange(callback: (config: Config) => void) {
    this.watchers.push(callback);
  }

  public getStats() {
    const activeProjects = this.getActiveProjects();
    const totalRekenings = new Set(
      activeProjects.flatMap(p => p.allowedRekenings)
    ).size;

    return {
      totalProjects: this.config.projects.length,
      activeProjects: activeProjects.length,
      totalRekenings,
      globalSettings: this.config.globalSettings
    };
  }
}

export const configManager = new ConfigManager();
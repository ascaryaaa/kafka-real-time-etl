import express from 'express';
import cors from 'cors';
import { configManager } from '../services/config-manager';
import { kafkaProcessor } from '../services/kafka-processor';
import { destinationDb } from '../database/destination';
import { ProjectConfig } from '../types';

const app = express();
const PORT = process.env.PORT || 3003;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    processor: {
      running: kafkaProcessor.isProcessorRunning(),
      stats: kafkaProcessor.getStats()
    }
  });
});

// Get current configuration
app.get('/api/config', (req, res) => {
  try {
    const config = configManager.getConfig();
    const stats = configManager.getStats();
    
    res.json({
      config,
      stats,
      processorStats: kafkaProcessor.getStats()
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get configuration' });
  }
});

// Get active projects
app.get('/api/projects', (req, res) => {
  try {
    const projects = configManager.getActiveProjects();
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get projects' });
  }
});

// Add new project
app.post('/api/projects', (req, res) => {
  try {
    const projectData: Omit<ProjectConfig, 'createdAt'> = req.body;
    
    // Validate required fields
    if (!projectData.id || !projectData.name || !projectData.allowedRekenings) {
      return res.status(400).json({ 
        error: 'Missing required fields: id, name, allowedRekenings' 
      });
    }

    // Check if project already exists
    if (configManager.getProjectById(projectData.id)) {
      return res.status(409).json({ 
        error: 'Project with this ID already exists' 
      });
    }

    const newProject: ProjectConfig = {
      ...projectData,
      createdAt: new Date().toISOString(),
      enabled: projectData.enabled ?? true
    };

    configManager.addProject(newProject);
    
    console.log(`✅ New project added: ${newProject.name} (${newProject.id})`);

    res.status(201).json({
      success: true,
      project: newProject,
      message: 'Project added successfully!'
    });
  } catch (error) {
    console.error('Failed to add project:', error);
    res.status(500).json({ error: 'Failed to add project' });
  }
});

// Get processing stats
app.get('/api/stats', (req, res) => {
  try {
    const processingStats = kafkaProcessor.getStats();
    const configStats = configManager.getStats();
    
    res.json({
      processing: processingStats,
      config: configStats,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

export function startServer() {
  app.listen(PORT, () => {
    console.log(`>> Consumer API server running on http://localhost:${PORT}`);
    console.log(`>> Health check: http://localhost:${PORT}/health`);
    console.log(`>> Config API: http://localhost:${PORT}/api/config`);
  });
}

export { app };
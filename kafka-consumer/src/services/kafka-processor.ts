import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';
import { configManager } from './config-manager';
import { destinationDb } from '../database/destination';
import { MutationEvent, ProcessingStats } from '../types';

class KafkaProcessor {
  private kafka: Kafka;
  private consumer: Consumer;
  private isRunning = false;
  private stats: ProcessingStats;

  constructor() {
    console.log('>> Kafka Configuration:');
    console.log('   Brokers:', process.env.KAFKA_BROKERS || 'localhost:9092');
    console.log('   Client ID:', process.env.KAFKA_CLIENT_ID || 'auto-pipeline-consumer');
    
    this.kafka = new Kafka({
      clientId: process.env.KAFKA_CLIENT_ID || 'auto-pipeline-consumer',
      brokers: [process.env.KAFKA_BROKERS || 'localhost:9092'],
    });

    const config = configManager.getConfig();
    this.consumer = this.kafka.consumer({ 
      groupId: config.globalSettings.consumerGroup 
    });

    this.stats = {
      totalProcessed: 0,
      totalFiltered: 0,
      totalPassed: 0,
      processingRate: 0,
      lastProcessedAt: new Date().toISOString(),
      byProject: {}
    };

    // Listen for config changes to update processing logic
    configManager.onConfigChange((newConfig) => {
      console.log('🔄 Config updated, processing logic refreshed');
    });
  }

  async start() {
    if (this.isRunning) {
      console.log('>> Kafka processor already running');
      return;
    }

    try {
      await this.consumer.connect();
      console.log('>> Kafka consumer connected');

      const config = configManager.getConfig();
      await this.consumer.subscribe({ 
        topic: config.globalSettings.kafkaTopic,
        fromBeginning: false // Only process new messages
      });

      console.log(`>> Subscribed to topic: ${config.globalSettings.kafkaTopic}`);

      await this.consumer.run({
        eachMessage: this.processMessage.bind(this),
      });

      this.isRunning = true;
      console.log('>> Real-time Kafka processor started!');

      // Start stats reporting
      this.startStatsReporting();

    } catch (error) {
      console.error('>> Failed to start Kafka processor:', error);
      throw error;
    }
  }

  private async processMessage({ topic, partition, message }: EachMessagePayload) {
    const startTime = Date.now();
    
    try {
      if (!message.value) {
        console.warn('⚠️  Received empty message');
        return;
      }

      const mutationEvent: MutationEvent = JSON.parse(message.value.toString());
      
      console.log(`>> Processing mutation: ${mutationEvent.id} for rekening ${mutationEvent.rekening}`);

      // Update stats
      this.stats.totalProcessed++;
      this.stats.lastProcessedAt = new Date().toISOString();

      // Check which projects need this mutation
      const targetProjects = configManager.shouldProcessMutation(mutationEvent.rekening);

      if (targetProjects.length === 0) {
        console.log(`>> Mutation ${mutationEvent.id} filtered out (rekening ${mutationEvent.rekening} not in any project)`);
        this.stats.totalFiltered++;
        return;
      }

      // Process for each target project
      for (const project of targetProjects) {
        try {
          await destinationDb.insertFilteredMutation(mutationEvent, project.id);
          
          // Update project stats
          if (!this.stats.byProject[project.id]) {
            this.stats.byProject[project.id] = {
              processed: 0,
              passed: 0,
              filterRate: 0
            };
          }
          
          this.stats.byProject[project.id].processed++;
          this.stats.byProject[project.id].passed++;
          this.stats.totalPassed++;

          console.log(`>> Mutation ${mutationEvent.id} processed for project ${project.id}`);
        } catch (error) {
          console.error(`>> Failed to process mutation for project ${project.id}:`, error);
        }
      }

      // Calculate processing rate
      const processingTime = Date.now() - startTime;
      this.stats.processingRate = processingTime;

    } catch (error) {
      console.error('>> Error processing message:', error);
    }
  }

  private startStatsReporting() {
    setInterval(() => {
      const config = configManager.getConfig();
      const activeProjects = configManager.getActiveProjects();
      
      console.log('\n>> REAL-TIME PROCESSING STATS:');
      console.log(`   Total Processed: ${this.stats.totalProcessed}`);
      console.log(`   Total Passed: ${this.stats.totalPassed}`);
      console.log(`   Total Filtered: ${this.stats.totalFiltered}`);
      console.log(`   Processing Rate: ${this.stats.processingRate}ms avg`);
      console.log(`   Active Projects: ${activeProjects.length}`);
      console.log(`   Last Processed: ${this.stats.lastProcessedAt}`);
      
      if (Object.keys(this.stats.byProject).length > 0) {
        console.log('   By Project:');
        Object.entries(this.stats.byProject).forEach(([projectId, stats]) => {
          const project = configManager.getProjectById(projectId);
          console.log(`     ${project?.name || projectId}: ${stats.passed} passed`);
        });
      }
      console.log('');
    }, 30000); // Report every 30 seconds
  }

  async stop() {
    if (!this.isRunning) return;

    try {
      await this.consumer.disconnect();
      this.isRunning = false;
      console.log('>> Kafka processor stopped');
    } catch (error) {
      console.error('>> Error stopping Kafka processor:', error);
    }
  }

  getStats(): ProcessingStats {
    return { ...this.stats };
  }

  isProcessorRunning(): boolean {
    return this.isRunning;
  }
}

export const kafkaProcessor = new KafkaProcessor();
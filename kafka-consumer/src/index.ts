// Load environment variables FIRST before any other imports
import dotenv from 'dotenv';
dotenv.config();

import { kafkaProcessor } from './services/kafka-processor';
import { configManager } from './services/config-manager';
import { startServer } from './api/server';

// Debug environment variables
console.log('>> Environment Variables Debug:');
console.log('   KAFKA_BROKERS:', process.env.KAFKA_BROKERS);
console.log('   PGHOST:', process.env.PGHOST);
console.log('   PGDATABASE:', process.env.PGDATABASE);
console.log('   PGUSER:', process.env.PGUSER);
console.log('   PGPASSWORD length:', process.env.PGPASSWORD?.length);

async function main() {
  console.log('>> Starting Real-time Auto-Pipeline Consumer...\n');

  try {
    // Display initial configuration
    const config = configManager.getConfig();
    const activeProjects = configManager.getActiveProjects();
    
    console.log('>> INITIAL CONFIGURATION:');
    console.log(`   Kafka Topic: ${config.globalSettings.kafkaTopic}`);
    console.log(`   Consumer Group: ${config.globalSettings.consumerGroup}`);
    console.log(`   PostgreSQL Host: ${process.env.PGHOST}`);
    console.log(`   PostgreSQL Database: ${process.env.PGDATABASE}`);
    console.log(`   Total Projects: ${config.projects.length}`);
    console.log(`   Active Projects: ${activeProjects.length}`);
    
    if (activeProjects.length > 0) {
      console.log('\n>> ACTIVE PROJECTS:');
      activeProjects.forEach(project => {
        console.log(`   • ${project.name} (${project.id})`);
        console.log(`     Allowed Rekenings: ${project.allowedRekenings.join(', ')}`);
      });
    } else {
      console.log('\n>> No active projects configured. Add projects via API to start filtering.');
    }

    console.log('\n>> Starting services...');

    // Start API server
    startServer();
    
    // Start Kafka processor
    await kafkaProcessor.start();

    console.log('\n>> ALL SERVICES STARTED SUCCESSFULLY!');
    console.log('\n>> REAL-TIME PROCESSING ACTIVE:');
    console.log('   • Source mutations will be filtered in real-time');
    console.log('   • Filtered data will appear in destination database instantly');
    console.log('   • Configuration can be updated via API without restart');
    
    console.log('\n>> AVAILABLE ENDPOINTS:');
    console.log('   • Health: http://localhost:3003/health');
    console.log('   • Config: http://localhost:3003/api/config');
    console.log('   • Projects: http://localhost:3003/api/projects');
    console.log('   • Stats: http://localhost:3003/api/stats');

    // Handle graceful shutdown
    process.on('SIGINT', async () => {
      console.log('\n>> Shutting down gracefully...');
      await kafkaProcessor.stop();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      console.log('\n>> Shutting down gracefully...');
      await kafkaProcessor.stop();
      process.exit(0);
    });

  } catch (error) {
    console.error('>> Failed to start consumer:', error);
    process.exit(1);
  }
}

// Start the application
main().catch(error => {
  console.error('❌ Unhandled error:', error);
  process.exit(1);
});
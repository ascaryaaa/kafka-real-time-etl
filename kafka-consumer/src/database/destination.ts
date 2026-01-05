import { Pool } from 'pg';
import { MutationEvent } from '../types';

const pool = new Pool({
  host: process.env.PGHOST,
  port: parseInt(process.env.PGPORT || '5432'),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  ssl: false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

console.log('>> Database Configuration:');
console.log('   Host:', process.env.PGHOST);
console.log('   Database:', process.env.PGDATABASE);
console.log('   User:', process.env.PGUSER);

export interface FilteredMutation {
  id: string;
  rekening: string;
  amount: number;
  description: string;
  received_at: string;
  source_timestamp: string;
  project_id: string;
}

class DestinationDatabase {
  constructor() {
    this.init();
  }

  private async init() {
    try {
      // Test connection
      const client = await pool.connect();
      console.log('>> Connected to PostgreSQL destination database');
      
      // Create table if not exists
      await client.query(`
        CREATE TABLE IF NOT EXISTS filtered_mutations (
          id VARCHAR(255) PRIMARY KEY,
          rekening VARCHAR(50) NOT NULL,
          amount DECIMAL(15,2) DEFAULT 0,
          description TEXT DEFAULT '',
          received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          source_timestamp VARCHAR(255),
          project_id VARCHAR(255)
        )
      `);
      
      // Add project_id column if it doesn't exist (for existing tables)
      try {
        await client.query(`
          ALTER TABLE filtered_mutations 
          ADD COLUMN IF NOT EXISTS project_id VARCHAR(255)
        `);
      } catch (error) {
        // Ignore error if column already exists
        console.log('Note: project_id column may already exist');
      }
      
      // Create indexes for better performance
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_filtered_mutations_rekening ON filtered_mutations(rekening)
      `);
      
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_filtered_mutations_received_at ON filtered_mutations(received_at)
      `);
      
      // Create project_id index only if column exists
      try {
        await client.query(`
          CREATE INDEX IF NOT EXISTS idx_filtered_mutations_project ON filtered_mutations(project_id)
        `);
      } catch (error) {
        console.log('Note: Could not create project_id index, column may not exist yet');
      }
      
      client.release();
      console.log('>> Destination database tables initialized');
    } catch (error) {
      console.error('>> Failed to initialize destination database:', error);
      throw error;
    }
  }

  async insertFilteredMutation(
    mutation: MutationEvent, 
    projectId: string
  ): Promise<void> {
    try {
      const client = await pool.connect();
      await client.query(
        `INSERT INTO filtered_mutations 
         (id, rekening, amount, description, source_timestamp, project_id) 
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET
         rekening = EXCLUDED.rekening,
         amount = EXCLUDED.amount,
         description = EXCLUDED.description,
         source_timestamp = EXCLUDED.source_timestamp,
         project_id = EXCLUDED.project_id,
         received_at = CURRENT_TIMESTAMP`,
        [
          mutation.id,
          mutation.rekening,
          mutation.amount,
          mutation.description,
          mutation.timestamp,
          projectId
        ]
      );
      client.release();
      console.log(`>> Inserted mutation ${mutation.id} for project ${projectId}`);
    } catch (error) {
      console.error('Failed to insert filtered mutation:', error);
      throw error;
    }
  }

  async getStats(): Promise<{
    total: number;
    byRekening: Record<string, number>;
    byProject: Record<string, number>;
  }> {
    try {
      const client = await pool.connect();
      
      // Get total count
      const totalResult = await client.query('SELECT COUNT(*) as total FROM filtered_mutations');
      const total = parseInt(totalResult.rows[0].total);
      
      // Get by rekening
      const rekeningResult = await client.query(
        'SELECT rekening, COUNT(*) as count FROM filtered_mutations GROUP BY rekening'
      );
      
      const byRekening: Record<string, number> = {};
      rekeningResult.rows.forEach(row => {
        byRekening[row.rekening] = parseInt(row.count);
      });
      
      // Get by project
      const projectResult = await client.query(
        'SELECT project_id, COUNT(*) as count FROM filtered_mutations GROUP BY project_id'
      );
      
      const byProject: Record<string, number> = {};
      projectResult.rows.forEach(row => {
        byProject[row.project_id] = parseInt(row.count);
      });
      
      client.release();
      return { total, byRekening, byProject };
    } catch (error) {
      console.error('Failed to get stats:', error);
      throw error;
    }
  }
}

export const destinationDb = new DestinationDatabase();
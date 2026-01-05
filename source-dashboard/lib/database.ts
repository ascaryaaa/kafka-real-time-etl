import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.PGHOST,
  port: parseInt(process.env.PGPORT || '5432'),
  database: process.env.PGDATABASE,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  ssl: false, // Set to true if your PostgreSQL requires SSL
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

export interface MutationRecord {
  id: string;
  rekening: string;
  amount?: number;
  description?: string;
  created_at: string;
}

class Database {
  constructor() {
    this.init();
  }

  private async init() {
    try {
      // Test connection
      const client = await pool.connect();
      console.log('>> Connected to PostgreSQL source database');
      
      // Create table if not exists
      await client.query(`
        CREATE TABLE IF NOT EXISTS mutations (
          id VARCHAR(255) PRIMARY KEY,
          rekening VARCHAR(50) NOT NULL,
          amount DECIMAL(15,2) DEFAULT 0,
          description TEXT DEFAULT '',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      
      // Create index for better performance
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_mutations_rekening ON mutations(rekening)
      `);
      
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_mutations_created_at ON mutations(created_at)
      `);
      
      client.release();
      console.log('>> Source database tables initialized');
    } catch (error) {
      console.error('>> Failed to initialize source database:', error);
      throw error;
    }
  }

  async getAllMutations(): Promise<MutationRecord[]> {
    try {
      const client = await pool.connect();
      const result = await client.query(
        'SELECT * FROM mutations ORDER BY created_at DESC LIMIT 1000'
      );
      client.release();
      return result.rows;
    } catch (error) {
      console.error('Failed to fetch mutations:', error);
      throw error;
    }
  }

  async addMutation(mutation: Omit<MutationRecord, 'created_at'>): Promise<void> {
    try {
      const client = await pool.connect();
      await client.query(
        'INSERT INTO mutations (id, rekening, amount, description) VALUES ($1, $2, $3, $4)',
        [mutation.id, mutation.rekening, mutation.amount || 0, mutation.description || '']
      );
      client.release();
      console.log(`>> Added mutation ${mutation.id} for rekening ${mutation.rekening}`);
    } catch (error) {
      console.error('Failed to add mutation:', error);
      throw error;
    }
  }
}

export const database = new Database();
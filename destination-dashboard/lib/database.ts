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

export interface FilteredMutation {
  id: string;
  rekening: string;
  amount: number;
  description: string;
  received_at: string;
  source_timestamp: string;
}

class DestinationDatabase {
  constructor() {
    this.init();
  }

  private async init() {
    try {
      // Test connection
      const client = await pool.connect();
      console.log('✅ Connected to PostgreSQL destination database');
      
      // Create table if not exists
      await client.query(`
        CREATE TABLE IF NOT EXISTS filtered_mutations (
          id VARCHAR(255) PRIMARY KEY,
          rekening VARCHAR(50) NOT NULL,
          amount DECIMAL(15,2) DEFAULT 0,
          description TEXT DEFAULT '',
          received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          source_timestamp VARCHAR(255)
        )
      `);
      
      // Create indexes for better performance
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_filtered_mutations_rekening ON filtered_mutations(rekening)
      `);
      
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_filtered_mutations_received_at ON filtered_mutations(received_at)
      `);
      
      client.release();
      console.log('✅ Destination database tables initialized');
    } catch (error) {
      console.error('❌ Failed to initialize destination database:', error);
      throw error;
    }
  }

  async getAllFilteredMutations(): Promise<FilteredMutation[]> {
    try {
      const client = await pool.connect();
      const result = await client.query(
        'SELECT * FROM filtered_mutations ORDER BY received_at DESC LIMIT 1000'
      );
      client.release();
      return result.rows;
    } catch (error) {
      console.error('Failed to fetch filtered mutations:', error);
      throw error;
    }
  }

  async addFilteredMutation(mutation: Omit<FilteredMutation, 'received_at'>): Promise<void> {
    try {
      const client = await pool.connect();
      await client.query(
        `INSERT INTO filtered_mutations (id, rekening, amount, description, source_timestamp) 
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE SET
         rekening = EXCLUDED.rekening,
         amount = EXCLUDED.amount,
         description = EXCLUDED.description,
         source_timestamp = EXCLUDED.source_timestamp,
         received_at = CURRENT_TIMESTAMP`,
        [mutation.id, mutation.rekening, mutation.amount, mutation.description, mutation.source_timestamp]
      );
      client.release();
      console.log(`✅ Added filtered mutation ${mutation.id} for rekening ${mutation.rekening}`);
    } catch (error) {
      console.error('Failed to add filtered mutation:', error);
      throw error;
    }
  }

  async getStats(): Promise<{ total: number; byRekening: Record<string, number> }> {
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
      
      client.release();
      return { total, byRekening };
    } catch (error) {
      console.error('Failed to get stats:', error);
      throw error;
    }
  }
}

export const destinationDatabase = new DestinationDatabase();
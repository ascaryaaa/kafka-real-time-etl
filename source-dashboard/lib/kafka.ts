import { Kafka } from 'kafkajs';

const kafka = new Kafka({
  clientId: 'source-dashboard',
  brokers: [process.env.KAFKA_BROKERS || 'localhost:9092'],
});

const producer = kafka.producer();

export interface KafkaMessage {
  id: string;
  rekening: string;
  amount: number;
  description: string;
  timestamp: string;
}

class KafkaProducer {
  private isConnected = false;

  async connect() {
    if (!this.isConnected) {
      await producer.connect();
      this.isConnected = true;
      console.log('Kafka producer connected');
    }
  }

  async sendMutation(mutation: KafkaMessage) {
    await this.connect();
    
    try {
      await producer.send({
        topic: 'source-mutations',
        messages: [
          {
            key: mutation.id,
            value: JSON.stringify(mutation),
            timestamp: Date.now().toString(),
          },
        ],
      });
      console.log('Message sent to Kafka:', mutation.id);
    } catch (error) {
      console.error('Failed to send message to Kafka:', error);
      throw error;
    }
  }

  async disconnect() {
    if (this.isConnected) {
      await producer.disconnect();
      this.isConnected = false;
    }
  }
}

export const kafkaProducer = new KafkaProducer();
const redis = require("redis");

const CHANNELS = {
  TEST: "TEST",
  BLOCKCHAIN: "BLOCKCHAIN",
};

class PubSub {
  constructor({ blockchain } = {}) {
    this.blockchain = blockchain;
    this.publisher = redis.createClient();
    this.subscriber = redis.createClient();
    this.connected = false;

    // Immediately connect
    this.connect();
  }

  async connect() {
    if (this.connected) return;

    try {
      // Connect publisher and subscriber
      await this.publisher.connect();
      await this.subscriber.connect();

      // Subscribe to channels with callback
      await this.subscriber.subscribe(CHANNELS.TEST, (message) => {
        this.handleMessage(CHANNELS.TEST, message);
      });

      await this.subscriber.subscribe(CHANNELS.BLOCKCHAIN, (message) => {
        this.handleMessage(CHANNELS.BLOCKCHAIN, message);
      });

      this.connected = true;
      console.log("✅ Redis Pub/Sub connected successfully");
    } catch (err) {
      console.error("❌ Redis connection error:", err);
    }
  }

  handleMessage(channel, message) {
    console.log(`📩 Message received | Channel: ${channel} | Message: ${message}`);

    try {
      const parsedMessage = JSON.parse(message);

      if (channel === CHANNELS.BLOCKCHAIN && this.blockchain) {
        this.blockchain.replaceChain(parsedMessage);
      }
    } catch (err) {
      console.error("❌ Error parsing message:", err.message);
    }
  }

  async publish({ channel, message }) {
    if (!this.connected) await this.connect();
    await this.publisher.publish(channel, message);
  }

  async broadcastChain() {
    if (!this.blockchain) return;
    if (!this.connected) await this.connect();

    await this.publish({
      channel: CHANNELS.BLOCKCHAIN,
      message: JSON.stringify(this.blockchain.chain),
    });
  }
}

module.exports = PubSub;

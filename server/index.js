const bodyParser = require("body-parser");
const express = require("express");
const request = require("request");
const Blockchain = require("./blockchain");
const PubSub = require("./publishsubscribe");

const app = express();
const blockchain = new Blockchain();
const pubsub = new PubSub({ blockchain });

const DEFAULT_PORT = 3000;
const ROOT_NODE_ADDRESS = `http://localhost:${DEFAULT_PORT}`;

// Delay broadcasting a bit to ensure Redis connects
setTimeout(() => pubsub.broadcastChain(), 2000);

app.use(bodyParser.json());

// ✅ Route: Get all blocks
app.get("/api/blocks", (req, res) => {
  res.json(blockchain.chain);
});

// ✅ Route: Mine a new block
app.post("/api/mine", (req, res) => {
  const { data } = req.body;

  blockchain.addBlock({ data });
  pubsub.broadcastChain();

  res.redirect("/api/blocks");
});

// ✅ Sync function
const syncChains = () => {
  request({ url: `${ROOT_NODE_ADDRESS}/api/blocks` }, (error, response, body) => {
    if (!error && response.statusCode === 200) {
      const rootChain = JSON.parse(body);
      console.log("🔄 Replacing chain on sync with:", rootChain);
      blockchain.replaceChain(rootChain);
    } else {
      console.error("❌ Sync failed:", error);
    }
  });
};

// ✅ Peer logic
let PEER_PORT;

if (process.env.GENERATE_PEER_PORT === "true") {
  PEER_PORT = DEFAULT_PORT + Math.ceil(Math.random() * 1000);
}

const PORT = PEER_PORT || DEFAULT_PORT;

app.listen(PORT, () => {
  console.log(`🚀 Listening on port ${PORT}`);

  // If it's a peer node, sync with root node
  if (PORT !== DEFAULT_PORT) {
    syncChains();
  }
});

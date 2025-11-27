/**
 * WebSocket Test Script
 * Tests the order execution flow with real-time updates
 */

const WebSocket = require('ws');

const BASE_URL = process.env.WS_URL || 'ws://localhost:3000';

function testOrderExecution() {
  console.log('🔌 Connecting to WebSocket...');
  
  const ws = new WebSocket(`${BASE_URL}/api/orders/execute`);
  
  ws.on('open', () => {
    console.log('✅ Connected to WebSocket\n');
    
    const order = {
      type: 'market',
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amountIn: 100,
      slippage: 0.01
    };
    
    console.log('📤 Submitting order:', JSON.stringify(order, null, 2));
    ws.send(JSON.stringify(order));
  });
  
  ws.on('message', (data) => {
    const message = JSON.parse(data.toString());
    const timestamp = new Date(message.timestamp).toLocaleTimeString();
    
    console.log(`\n[${timestamp}] Status: ${message.status.toUpperCase()}`);
    
    if (message.orderId) {
      console.log(`Order ID: ${message.orderId}`);
    }
    
    if (message.data) {
      if (message.data.quotes) {
        console.log('\n📊 DEX Quotes:');
        message.data.quotes.forEach(q => {
          console.log(`  ${q.dex.toUpperCase()}: ${q.estimatedOutput.toFixed(2)} (price: ${q.price.toFixed(4)})`);
        });
      }
      
      if (message.data.selectedDex) {
        console.log(`\n🎯 Selected DEX: ${message.data.selectedDex.toUpperCase()}`);
      }
      
      if (message.data.txHash) {
        console.log(`\n✅ Transaction Hash: ${message.data.txHash}`);
        console.log(`Executed Price: ${message.data.executedPrice?.toFixed(4)}`);
      }
      
      if (message.data.error) {
        console.log(`\n❌ Error: ${message.data.error}`);
      }
    }
    
    if (message.status === 'confirmed' || message.status === 'failed') {
      console.log('\n🏁 Order execution complete!');
      ws.close();
    }
  });
  
  ws.on('error', (error) => {
    console.error('\n❌ WebSocket error:', error.message);
  });
  
  ws.on('close', () => {
    console.log('\n🔌 WebSocket connection closed');
  });
}

// Run multiple orders concurrently
function testConcurrentOrders(count = 3) {
  console.log(`\n🚀 Testing ${count} concurrent orders...\n`);
  
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      console.log(`\n--- Order ${i + 1} ---`);
      testOrderExecution();
    }, i * 100); // Stagger by 100ms
  }
}

// Parse command line arguments
const args = process.argv.slice(2);
const concurrent = args.includes('--concurrent');
const count = parseInt(args.find(arg => arg.startsWith('--count='))?.split('=')[1]) || 3;

if (concurrent) {
  testConcurrentOrders(count);
} else {
  testOrderExecution();
}

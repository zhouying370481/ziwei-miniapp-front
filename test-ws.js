const WebSocket = require('ws');

console.log('🔍 开始测试远程WebSocket连接...');
console.log('📡 连接地址: wss://api.jieyiai.store/ws');

const ws = new WebSocket('wss://api.jieyiai.store/ws');
let receivedCount = 0;

ws.on('open', () => {
  console.log('✅ WebSocket连接成功！');
  
  const message = JSON.stringify({
    type: 'daily',
    payload: {
      date: new Date().toISOString()
    },
    id: 'test-' + Date.now()
  });
  
  console.log('📤 发送消息:', message);
  ws.send(message);
});

ws.on('message', (data) => {
  receivedCount++;
  console.log(`📨 收到消息 #${receivedCount}:`, data.toString());
  
  try {
    const msg = JSON.parse(data.toString());
    if (msg.type === 'done') {
      console.log('✅ 测试完成！');
      ws.close();
      process.exit(0);
    } else if (msg.type === 'error') {
      console.error('❌ 收到错误:', msg.message);
      ws.close();
      process.exit(1);
    }
  } catch (e) {
    // 忽略解析错误，可能是delta片段
  }
});

ws.on('error', (err) => {
  console.error('❌ WebSocket错误:', err);
  process.exit(1);
});

ws.on('close', (code, reason) => {
  console.log(`🔌 WebSocket关闭: code=${code}, reason=${reason}`);
});

// 超时处理
setTimeout(() => {
  console.error('⏰ 测试超时！');
  ws.close();
  process.exit(1);
}, 60000);

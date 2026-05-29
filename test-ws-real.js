
const WebSocket = require('ws');

console.log('🔍 开始测试远程WebSocket连接...');
console.log('📡 连接地址: wss://api.jieyiai.store/ws\n');

const ws = new WebSocket('wss://api.jieyiai.store/ws');
let receivedCount = 0;

// 模拟一个fortune对象，从刚才curl获取的数据
const fortune = {
  "date": "2026-5-28",
  "hexagram": {
    "number": 10,
    "name": "履",
    "composition": "天泽履",
    "upper": "乾",
    "lower": "兑",
    "meaning": "履虎尾，不咥人，亨",
    "niInterpretation": "行事谨慎之卦，如履虎尾",
    "divination": "小心谨慎可化险为夷"
  },
  "score": "末吉",
  "luckyDirection": "南",
  "luckyColor": "青",
  "luckyNumber": 9,
  "advice": "宜静观其变，等待时机。",
  "career": "工作中有新的机会出现，值得把握。",
  "love": "感情运势良好，适合表达心意。",
  "health": "需注意休息，避免过度劳累。"
};

ws.on('open', () => {
  console.log('✅ WebSocket连接成功！\n');
  
  const msg = JSON.stringify({
    type: 'daily',
    payload: { fortune },
    id: 'test-' + Date.now()
  });
  
  console.log('📤 发送消息:', msg);
  console.log('');
  
  ws.send(msg);
});

ws.on('message', (data) => {
  receivedCount++;
  const str = data.toString();
  
  try {
    const json = JSON.parse(str);
    console.log(`📨 收到消息 #${receivedCount} (JSON):`);
    console.log('   type:', json.type);
    if (json.text) console.log('   text:', json.text);
    if (json.id) console.log('   id:', json.id);
    if (json.message) console.log('   message:', json.message);
  } catch (e) {
    console.log(`📨 收到消息 #${receivedCount} (plain):`);
    console.log('   content:', str);
  }
  
  console.log('');
});

ws.on('error', (err) => {
  console.error('❌ WebSocket错误:', err);
});

ws.on('close', (code, reason) => {
  console.log(`🔌 WebSocket关闭: code=${code}, reason=${reason}`);
  console.log(`总共收到 ${receivedCount} 条消息`);
});

// 超时处理
setTimeout(() => {
  console.error('⏰ 测试超时（60秒）！');
  ws.close();
  process.exit(1);
}, 60000);

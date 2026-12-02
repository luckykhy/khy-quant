/**
 * 测试新的 AKShare V2 脚本
 */
const { spawn } = require('child_process');
const path = require('path');

console.log('═'.repeat(60));
console.log('测试 AKShare V2 脚本');
console.log('═'.repeat(60));

const scriptPath = path.join(__dirname, 'akshare_scripts', 'akshare_data_v2.py');

// 测试1: 获取沪深300指数数据
console.log('\n[测试1] 沪深300指数 (000300)');
console.log('─'.repeat(60));

const args1 = ['kline', '000300', 'daily', '20050101', '20260302', 'index'];
const pythonCmd = process.platform === 'win32' ? 'py' : 'python3';
console.log(`命令: ${pythonCmd} ${scriptPath} ${args1.join(' ')}`);

const python1 = spawn(pythonCmd, [scriptPath, ...args1]);

let stdout1 = '';
let stderr1 = '';

python1.stdout.on('data', (data) => {
  stdout1 += data.toString();
});

python1.stderr.on('data', (data) => {
  stderr1 += data.toString();
  process.stderr.write(data);
});

python1.on('close', (code) => {
  console.log(`\n退出码: ${code}`);
  
  if (code === 0) {
    try {
      const result = JSON.parse(stdout1);
      if (result.success) {
        console.log(`✅ 成功获取 ${result.count} 条K线数据`);
        console.log(`   数据源: ${result.source}`);
        if (result.kline && result.kline.length > 0) {
          const first = result.kline[0];
          const last = result.kline[result.kline.length - 1];
          console.log(`   日期范围: ${first.time} 至 ${last.time}`);
          console.log(`   最新数据: 时间=${last.time}, 收盘=${last.close}`);
        }
      } else {
        console.log(`❌ 失败: ${result.error}`);
      }
    } catch (e) {
      console.log(`❌ JSON解析失败: ${e.message}`);
      console.log(`   输出: ${stdout1}`);
    }
  } else {
    console.log(`❌ Python脚本执行失败`);
  }
  
  // 测试2: 获取上证指数数据
  console.log('\n[测试2] 上证指数 (000001)');
  console.log('─'.repeat(60));
  
  const args2 = ['kline', '000001', 'daily', '20050101', '20260302', 'index'];
  console.log(`命令: ${pythonCmd} ${scriptPath} ${args2.join(' ')}`);
  
  const python2 = spawn(pythonCmd, [scriptPath, ...args2]);
  
  let stdout2 = '';
  let stderr2 = '';
  
  python2.stdout.on('data', (data) => {
    stdout2 += data.toString();
  });
  
  python2.stderr.on('data', (data) => {
    stderr2 += data.toString();
    process.stderr.write(data);
  });
  
  python2.on('close', (code2) => {
    console.log(`\n退出码: ${code2}`);
    
    if (code2 === 0) {
      try {
        const result = JSON.parse(stdout2);
        if (result.success) {
          console.log(`✅ 成功获取 ${result.count} 条K线数据`);
          console.log(`   数据源: ${result.source}`);
          if (result.kline && result.kline.length > 0) {
            const first = result.kline[0];
            const last = result.kline[result.kline.length - 1];
            console.log(`   日期范围: ${first.time} 至 ${last.time}`);
            console.log(`   最新数据: 时间=${last.time}, 收盘=${last.close}`);
          }
        } else {
          console.log(`❌ 失败: ${result.error}`);
        }
      } catch (e) {
        console.log(`❌ JSON解析失败: ${e.message}`);
        console.log(`   输出: ${stdout2}`);
      }
    } else {
      console.log(`❌ Python脚本执行失败`);
    }
    
    console.log('\n' + '═'.repeat(60));
    console.log('测试完成');
    console.log('═'.repeat(60));
  });
});

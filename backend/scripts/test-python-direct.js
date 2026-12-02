// 直接测试Python脚本调用
const { spawn } = require('child_process');
const path = require('path');

console.log('════════════════════════════════════════════════════════════');
console.log('直接测试Python脚本');
console.log('════════════════════════════════════════════════════════════\n');

const scriptPath = path.join(__dirname, 'akshare_scripts/akshare_data.py');
const symbol = 'sh000300';
const period = 'daily';
const startDate = '20050408';
const endDate = '';
const instrumentType = 'index';

const args = ['kline', symbol, period, startDate, endDate, instrumentType];

console.log(`脚本路径: ${scriptPath}`);
console.log(`参数: ${args.join(' ')}\n`);
console.log('执行中...\n');

const python = spawn('python', [scriptPath, ...args]);

let stdout = '';
let stderr = '';

python.stdout.on('data', (data) => {
  stdout += data.toString();
});

python.stderr.on('data', (data) => {
  stderr += data.toString();
  console.log('[Python stderr]', data.toString());
});

python.on('close', (code) => {
  console.log('\n════════════════════════════════════════════════════════════');
  console.log('执行结果');
  console.log('════════════════════════════════════════════════════════════\n');
  
  console.log(`退出码: ${code}\n`);
  
  if (stderr) {
    console.log('调试信息:');
    console.log(stderr);
    console.log('');
  }
  
  if (stdout) {
    try {
      const result = JSON.parse(stdout);
      console.log('✅ JSON解析成功\n');
      console.log(`成功: ${result.success}`);
      console.log(`数据源: ${result.source}`);
      console.log(`K线条数: ${result.count || result.kline?.length || 0}`);
      
      if (result.kline && result.kline.length > 0) {
        console.log(`\n时间范围:`);
        console.log(`  最早: ${result.kline[0].time}`);
        console.log(`  最新: ${result.kline[result.kline.length - 1].time}`);
        
        console.log(`\n前3条数据:`);
        result.kline.slice(0, 3).forEach((k, i) => {
          console.log(`  ${i + 1}. ${k.time}: 开=${k.open}, 高=${k.high}, 低=${k.low}, 收=${k.close}`);
        });
      }
      
      if (result.error) {
        console.log(`\n❌ 错误: ${result.error}`);
      }
    } catch (e) {
      console.log('❌ JSON解析失败\n');
      console.log('原始输出:');
      console.log(stdout);
    }
  } else {
    console.log('❌ 无输出');
  }
  
  console.log('\n════════════════════════════════════════════════════════════');
});

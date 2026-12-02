/**
 * 调试 AKShare 数据获取
 * 直接调用 Python 脚本查看原始数据
 */
const { spawn } = require('child_process');
const path = require('path');

const pythonPath = 'D:\\Users\\25789\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';
const scriptPath = path.join(__dirname, 'src', 'services', 'akshareService.py');

async function testKlineData(symbol, instrumentType) {
  return new Promise((resolve, reject) => {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`测试: ${symbol} (${instrumentType})`);
    console.log('='.repeat(60));
    
    const args = ['kline', symbol, 'daily', '20260201', '20260228', instrumentType];
    console.log(`命令: python akshareService.py ${args.join(' ')}`);
    console.log();
    
    const childProcess = spawn(pythonPath, [scriptPath, ...args], {
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
    });
    
    let stdout = '';
    let stderr = '';
    
    childProcess.stdout.on('data', (data) => {
      stdout += data.toString();
    });
    
    childProcess.stderr.on('data', (data) => {
      stderr += data.toString();
      console.log('[Python]', data.toString().trim());
    });
    
    childProcess.on('close', (code) => {
      if (code !== 0) {
        console.error('❌ 进程退出码:', code);
        console.error('错误输出:', stderr);
        reject(new Error(`Exit code: ${code}`));
        return;
      }
      
      try {
        const result = JSON.parse(stdout);
        console.log('\n✅ 成功获取数据');
        console.log(`   成功: ${result.success}`);
        console.log(`   K线数量: ${result.count}`);
        console.log(`   数据源: ${result.source}`);
        
        if (result.kline && result.kline.length > 0) {
          const latest = result.kline[result.kline.length - 1];
          console.log('\n📊 最新数据:');
          console.log(`   日期: ${latest.date}`);
          console.log(`   开盘: ${latest.open}`);
          console.log(`   最高: ${latest.high}`);
          console.log(`   最低: ${latest.low}`);
          console.log(`   收盘: ${latest.close}`);
          console.log(`   成交量: ${latest.volume}`);
          
          // 显示前3条和后3条
          console.log('\n📈 数据样本:');
          console.log('   前3条:');
          result.kline.slice(0, 3).forEach((k, i) => {
            console.log(`     ${i+1}. ${k.date}: 收盘=${k.close}`);
          });
          console.log('   后3条:');
          result.kline.slice(-3).forEach((k, i) => {
            console.log(`     ${result.kline.length - 2 + i}. ${k.date}: 收盘=${k.close}`);
          });
        }
        
        resolve(result);
      } catch (error) {
        console.error('❌ 解析JSON失败:', error.message);
        console.error('原始输出:', stdout.substring(0, 500));
        reject(error);
      }
    });
  });
}

async function main() {
  console.log('='.repeat(60));
  console.log('调试 AKShare 数据获取');
  console.log('='.repeat(60));
  
  try {
    // 测试上证指数
    await testKlineData('000001', 'index');
    
    // 测试深证成指
    await testKlineData('399001', 'index');
    
    // 测试贵州茅台
    await testKlineData('600519', 'stock');
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ 所有测试完成');
    console.log('='.repeat(60));
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
  }
}

main();

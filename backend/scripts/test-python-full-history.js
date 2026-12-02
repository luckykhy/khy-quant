/**
 * 测试Python脚本直接获取完整历史数据
 */

const pythonDataSourceService = require('../src/services/pythonDataSourceService');

async function testPythonScript() {
  console.log('🚀 测试Python脚本获取完整历史数据\n');
  console.log('='.repeat(60));
  
  try {
    const symbol = '000300'; // 沪深300（不带前缀）
    const startDate = '20050408'; // 2005-04-08
    const endDate = new Date().toISOString().split('T')[0].replace(/-/g, ''); // 今天
    
    console.log(`标的: ${symbol} (沪深300)`);
    console.log(`类型: index (指数)`);
    console.log(`开始日期: ${startDate} (2005-04-08)`);
    console.log(`结束日期: ${endDate}`);
    console.log('\n⏳ 请求中...\n');
    
    const startTime = Date.now();
    
    const result = await pythonDataSourceService.getKlineFromAKShare(symbol, {
      period: 'daily',
      startDate: startDate,
      endDate: endDate,
      instrumentType: 'index'
    });
    
    const responseTime = Date.now() - startTime;
    
    console.log('='.repeat(60));
    console.log('响应结果');
    console.log('='.repeat(60));
    console.log(`✅ 请求成功 (${responseTime}ms = ${(responseTime/1000).toFixed(1)}秒)`);
    console.log(`\n数据源: ${result.source}`);
    console.log(`K线条数: ${result.kline?.length || 0}`);
    
    if (result.kline && result.kline.length > 0) {
      const firstDate = result.kline[0].time;
      const lastDate = result.kline[result.kline.length - 1].time;
      
      console.log(`\n时间范围:`);
      console.log(`  最早日期: ${firstDate}`);
      console.log(`  最新日期: ${lastDate}`);
      
      // 计算时间跨度
      const startDate = new Date(firstDate);
      const endDate = new Date(lastDate);
      const daysDiff = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24));
      const yearsDiff = (daysDiff / 365).toFixed(1);
      
      console.log(`  时间跨度: ${daysDiff} 天 (约 ${yearsDiff} 年)`);
      
      // 显示前5条数据
      console.log(`\n前5条数据:`);
      for (let i = 0; i < Math.min(5, result.kline.length); i++) {
        const k = result.kline[i];
        console.log(`  ${i+1}. ${k.time}: 开=${k.open}, 高=${k.high}, 低=${k.low}, 收=${k.close}`);
      }
      
      // 显示最后5条数据
      console.log(`\n最后5条数据:`);
      const start = Math.max(0, result.kline.length - 5);
      for (let i = start; i < result.kline.length; i++) {
        const k = result.kline[i];
        console.log(`  ${i-start+1}. ${k.time}: 开=${k.open}, 高=${k.high}, 低=${k.low}, 收=${k.close}`);
      }
      
      // 验证结果
      console.log('\n' + '='.repeat(60));
      console.log('验证结果');
      console.log('='.repeat(60));
      
      const firstYear = new Date(firstDate).getFullYear();
      const expectedFirstYear = 2005;
      
      if (result.kline.length >= 4000) {
        console.log(`✅ 数据量充足: ${result.kline.length} 条 (>= 4000条)`);
      } else {
        console.log(`⚠️  数据量不足: ${result.kline.length} 条 (< 4000条)`);
      }
      
      if (firstYear === expectedFirstYear) {
        console.log(`✅ 起始年份正确: ${firstYear} (预期 ${expectedFirstYear})`);
      } else {
        console.log(`⚠️  起始年份不正确: ${firstYear} (预期 ${expectedFirstYear})`);
      }
      
      if (yearsDiff >= 18) {
        console.log(`✅ 时间跨度充足: ${yearsDiff} 年 (>= 18年)`);
      } else {
        console.log(`⚠️  时间跨度不足: ${yearsDiff} 年 (< 18年)`);
      }
      
      // 总结
      if (result.kline.length >= 4000 && firstYear === expectedFirstYear && yearsDiff >= 18) {
        console.log(`\n🎉 Python脚本获取完整历史数据成功！`);
        console.log(`   - 数据量: ${result.kline.length} 条`);
        console.log(`   - 时间跨度: ${yearsDiff} 年`);
        console.log(`   - 数据源: ${result.source}`);
      } else {
        console.log(`\n⚠️  数据可能不完整，请检查上面的验证结果`);
      }
      
    } else {
      console.log('\n❌ 没有返回K线数据');
    }
    
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    console.error(error.stack);
  }
}

testPythonScript().then(() => {
  console.log('\n✅ 测试完成');
  process.exit(0);
}).catch(error => {
  console.error('\n❌ 异常:', error);
  process.exit(1);
});

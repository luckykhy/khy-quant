/**
 * 测试智能缓存功能
 * 验证：只在获取到完整真实数据时才保存到数据库
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { KlineCache } = require('../src/models');

async function testSmartCache() {
  try {
    console.log('\n════════════════════════════════════════════════════════════');
    console.log('测试智能缓存功能');
    console.log('════════════════════════════════════════════════════════════\n');

    const symbol = 'sh000300';
    const period = 'daily';

    // 1. 清除现有缓存
    console.log('[步骤1] 清除现有缓存');
    console.log('────────────────────────────────────────────────────────────');
    
    const deletedCount = await KlineCache.destroy({
      where: { symbol, period }
    });
    
    console.log(`✅ 已清除 ${deletedCount} 条缓存记录\n`);

    // 2. 模拟前端请求（会触发数据获取和缓存）
    console.log('[步骤2] 模拟前端请求获取数据');
    console.log('────────────────────────────────────────────────────────────');
    console.log('请求URL: http://localhost:8080/api/comprehensive-data/kline');
    console.log(`参数: symbol=${symbol}, startDate=2005-04-08, endDate=2026-03-02, period=daily\n`);
    
    const http = require('http');
    
    const data = await new Promise((resolve, reject) => {
      const url = `http://localhost:8080/api/comprehensive-data/kline?symbol=${symbol}&startDate=2005-04-08&endDate=2026-03-02&period=daily`;
      
      http.get(url, (res) => {
        let body = '';
        
        res.on('data', (chunk) => {
          body += chunk;
        });
        
        res.on('end', () => {
          if (res.statusCode !== 200) {
            reject(new Error(`HTTP ${res.statusCode}: ${res.statusMessage}`));
          } else {
            try {
              resolve(JSON.parse(body));
            } catch (e) {
              reject(new Error(`解析JSON失败: ${e.message}`));
            }
          }
        });
      }).on('error', reject);
    });
    
    console.log(`✅ API响应成功`);
    console.log(`   数据源: ${data.source}`);
    console.log(`   数据质量: ${data.dataQuality}`);
    console.log(`   K线数量: ${data.kline?.length || 0}\n`);

    // 3. 检查数据库缓存
    console.log('[步骤3] 检查数据库缓存');
    console.log('────────────────────────────────────────────────────────────');
    
    const cachedCount = await KlineCache.count({
      where: { symbol, period }
    });
    
    console.log(`数据库中的缓存记录: ${cachedCount} 条\n`);

    // 4. 验证缓存策略
    console.log('[步骤4] 验证缓存策略');
    console.log('────────────────────────────────────────────────────────────');
    
    if (data.dataQuality === 'high' && data.kline?.length >= 100) {
      if (cachedCount > 0) {
        console.log('✅ 缓存策略正确：检测到完整真实数据，已保存到数据库');
        console.log(`   API返回: ${data.kline.length} 条`);
        console.log(`   数据库: ${cachedCount} 条`);
      } else {
        console.log('❌ 缓存策略失败：应该保存但未保存');
      }
    } else {
      if (cachedCount === 0) {
        console.log('✅ 缓存策略正确：数据质量不足，未保存到数据库');
        console.log(`   数据质量: ${data.dataQuality}`);
        console.log(`   数据量: ${data.kline?.length || 0}`);
      } else {
        console.log('⚠️ 缓存策略异常：不应该保存但保存了');
      }
    }

    // 5. 测试第二次请求（应该从缓存读取）
    console.log('\n[步骤5] 测试第二次请求（应该从缓存读取）');
    console.log('────────────────────────────────────────────────────────────');
    
    const data2 = await new Promise((resolve, reject) => {
      const url = `http://localhost:8080/api/comprehensive-data/kline?symbol=${symbol}&startDate=2005-04-08&endDate=2026-03-02&period=daily`;
      
      http.get(url, (res) => {
        let body = '';
        
        res.on('data', (chunk) => {
          body += chunk;
        });
        
        res.on('end', () => {
          if (res.statusCode !== 200) {
            reject(new Error(`HTTP ${res.statusCode}: ${res.statusMessage}`));
          } else {
            try {
              resolve(JSON.parse(body));
            } catch (e) {
              reject(new Error(`解析JSON失败: ${e.message}`));
            }
          }
        });
      }).on('error', reject);
    });
    
    console.log(`✅ 第二次请求成功`);
    console.log(`   数据源: ${data2.source}`);
    console.log(`   数据质量: ${data2.dataQuality}`);
    console.log(`   K线数量: ${data2.kline?.length || 0}`);
    
    if (data2.dataQuality?.includes('cached')) {
      console.log('✅ 成功从缓存读取数据');
    } else {
      console.log('⚠️ 未从缓存读取（可能重新获取了数据）');
    }

    console.log('\n════════════════════════════════════════════════════════════');
    console.log('测试完成');
    console.log('════════════════════════════════════════════════════════════');

    process.exit(0);

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// 等待后端启动
setTimeout(() => {
  testSmartCache();
}, 1000);

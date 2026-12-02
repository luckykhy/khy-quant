/**
 * 测试脚本路径是否正确
 */

const path = require('path');
const fs = require('fs');

console.log('🔍 检查Python脚本路径\n');

// 当前文件位置
const currentFile = __filename;
console.log(`当前文件: ${currentFile}`);

// pythonDataSourceService.js 的位置
const serviceFile = path.join(__dirname, '../src/services/pythonDataSourceService.js');
console.log(`服务文件: ${serviceFile}`);
console.log(`服务文件存在: ${fs.existsSync(serviceFile)}`);

// 从服务文件位置计算脚本路径
const scriptPath1 = path.join(__dirname, '../src/services/../akshare_scripts/akshare_data_full_history.py');
const scriptPath2 = path.join(__dirname, '../src/services/../../akshare_scripts/akshare_data_full_history.py');
const scriptPath3 = path.join(__dirname, 'akshare_scripts/akshare_data_full_history.py');

console.log(`\n测试路径1 (../): ${scriptPath1}`);
console.log(`  存在: ${fs.existsSync(scriptPath1)}`);

console.log(`\n测试路径2 (../../): ${scriptPath2}`);
console.log(`  存在: ${fs.existsSync(scriptPath2)}`);

console.log(`\n测试路径3 (直接): ${scriptPath3}`);
console.log(`  存在: ${fs.existsSync(scriptPath3)}`);

// 列出 akshare_scripts 目录的文件
const scriptsDir = path.join(__dirname, 'akshare_scripts');
console.log(`\n📁 akshare_scripts 目录: ${scriptsDir}`);
if (fs.existsSync(scriptsDir)) {
  const files = fs.readdirSync(scriptsDir);
  console.log(`  文件列表:`);
  files.forEach(file => {
    console.log(`    - ${file}`);
  });
} else {
  console.log(`  ❌ 目录不存在`);
}

// 正确的路径
const correctPath = path.join(__dirname, 'akshare_scripts/akshare_data_full_history.py');
console.log(`\n✅ 正确路径: ${correctPath}`);
console.log(`   存在: ${fs.existsSync(correctPath)}`);

if (fs.existsSync(correctPath)) {
  const stats = fs.statSync(correctPath);
  console.log(`   大小: ${stats.size} 字节`);
  console.log(`   修改时间: ${stats.mtime}`);
}

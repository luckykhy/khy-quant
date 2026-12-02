/**
 * 测试日期问题
 */
console.log('当前日期测试');
console.log('═'.repeat(60));

const now = new Date();
console.log('Date对象:', now);
console.log('ISO字符串:', now.toISOString());
console.log('本地字符串:', now.toLocaleString('zh-CN'));
console.log('年:', now.getFullYear());
console.log('月:', now.getMonth() + 1);
console.log('日:', now.getDate());

console.log('\n计算1年前:');
const oneYearAgo = new Date();
oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
console.log('1年前:', oneYearAgo.toISOString().split('T')[0]);

console.log('\n格式化为YYYYMMDD:');
const startDate = oneYearAgo.toISOString().split('T')[0].replace(/-/g, '');
const endDate = now.toISOString().split('T')[0].replace(/-/g, '');
console.log('开始日期:', startDate);
console.log('结束日期:', endDate);

console.log('\n正确的日期应该是:');
console.log('开始日期: 20240302 (2024年3月2日)');
console.log('结束日期: 20250302 (2025年3月2日)');

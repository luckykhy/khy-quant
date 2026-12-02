/**
 * 动态探测当前系统可用的 Python 可执行文件路径
 * 优先级：PYTHON_PATH 环境变量 > where/which 命令查找 > 常见命令名兜底
 */
const { execSync } = require('child_process');

let _cached = null;

function findPython() {
  if (_cached) return _cached;

  // 1. 优先读环境变量（部署时可手动指定）
  if (process.env.PYTHON_PATH) {
    _cached = process.env.PYTHON_PATH;
    return _cached;
  }

  // 2. 用系统命令动态查找
  const candidates = process.platform === 'win32'
    ? ['python', 'py', 'python3']
    : ['python3', 'python'];

  for (const cmd of candidates) {
    try {
      const found = execSync(
        process.platform === 'win32' ? `where ${cmd}` : `which ${cmd}`,
        { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
      ).trim().split('\n')[0].trim();

      if (found) {
        // 验证该 Python 能正常运行
        execSync(`"${found}" -c "import sys; sys.exit(0)"`, { stdio: 'pipe' });
        _cached = found;
        console.log(`✅ 找到 Python: ${found}`);
        return _cached;
      }
    } catch { /* 继续尝试下一个 */ }
  }

  // 3. 兜底：直接用命令名，让系统 PATH 去解析
  _cached = process.platform === 'win32' ? 'python' : 'python3';
  console.warn(`⚠️ 未能精确定位 Python，使用默认命令: ${_cached}`);
  return _cached;
}

module.exports = { findPython };

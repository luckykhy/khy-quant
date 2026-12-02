// 批量修复便携版npm缺失的依赖包
const https = require('https');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const npmModules = path.join(__dirname, 'node-portable/node_modules/npm/node_modules');

// 需要修复的包（从registry下载完整版）
const packages = [
  'abort-controller@3.0.0',
  'debug@4.3.4',
  'event-target-shim@5.0.1',
  'fastest-levenshtein@1.0.16',
  'function-bind@1.1.1',
  'ip@2.0.0',
  'lru-cache@10.0.1',
];

function download(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return download(res.headers.location).then(resolve).catch(reject);
      }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    }).on('error', reject);
  });
}

function extractTgz(buffer, targetDir) {
  return new Promise((resolve, reject) => {
    zlib.gunzip(buffer, (err, tar) => {
      if (err) return reject(err);
      let offset = 0, count = 0;
      while (offset < tar.length - 512) {
        const header = tar.slice(offset, offset + 512);
        if (header.every(b => b === 0)) break;
        const name = header.slice(0, 100).toString('utf8').replace(/\0/g, '');
        const size = parseInt(header.slice(124, 136).toString('utf8').trim(), 8) || 0;
        const type = header[156];
        offset += 512;
        if (name) {
          const rel = name.replace(/^package\//, '');
          const full = path.join(targetDir, rel);
          if (type === 53) { // directory
            fs.mkdirSync(full, { recursive: true });
          } else if (size > 0) {
            fs.mkdirSync(path.dirname(full), { recursive: true });
            fs.writeFileSync(full, tar.slice(offset, offset + size));
            count++;
          }
        }
        offset += Math.ceil(size / 512) * 512;
      }
      resolve(count);
    });
  });
}

async function fixPackage(nameVer) {
  const [name, version] = nameVer.split('@');
  const url = `https://registry.npmjs.org/${name}/-/${name}-${version}.tgz`;
  const targetDir = path.join(npmModules, name);
  
  console.log(`[${name}@${version}] 下载中...`);
  try {
    const buf = await download(url);
    const count = await extractTgz(buf, targetDir);
    console.log(`[${name}@${version}] 修复完成，${count} 个文件`);
  } catch (e) {
    console.error(`[${name}@${version}] 失败: ${e.message}`);
  }
}

(async () => {
  console.log(`开始修复 ${packages.length} 个缺失的包...\n`);
  for (const pkg of packages) {
    await fixPackage(pkg);
  }
  console.log('\n全部完成！请运行 npm --version 验证');
})();

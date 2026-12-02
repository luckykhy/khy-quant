// 修复便携版npm - 下载完整的npm包替换残缺版
const https = require('https');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const targetDir = path.join(__dirname, 'node-portable/node_modules/npm/node_modules/lru-cache');

function downloadAndExtract() {
  console.log('正在从 npm registry 下载 semver...');
  
  const url = 'https://registry.npmjs.org/semver/-/semver-7.6.0.tgz';
  
  https.get(url, (res) => {
    if (res.statusCode === 302 || res.statusCode === 301) {
      https.get(res.headers.location, handleResponse);
    } else {
      handleResponse(res);
    }
  }).on('error', err => console.error('下载失败:', err.message));
}

function handleResponse(res) {
  const chunks = [];
  res.on('data', chunk => chunks.push(chunk));
  res.on('end', () => {
    const tgzBuffer = Buffer.concat(chunks);
    console.log('下载完成，大小:', tgzBuffer.length, 'bytes');
    
    // 解压 gzip
    zlib.gunzip(tgzBuffer, (err, tarBuffer) => {
      if (err) return console.error('解压gzip失败:', err);
      extractTar(tarBuffer);
    });
  });
}

function extractTar(buffer) {
  // 确保目标目录存在
  fs.mkdirSync(targetDir, { recursive: true });
  
  let offset = 0;
  let fileCount = 0;
  
  while (offset < buffer.length - 512) {
    // 读取 tar header (512 bytes)
    const header = buffer.slice(offset, offset + 512);
    
    // 检查是否是空块（结束标志）
    if (header.every(b => b === 0)) break;
    
    // 解析文件名
    const nameRaw = header.slice(0, 100).toString('utf8').replace(/\0/g, '');
    // 解析文件大小（八进制）
    const sizeStr = header.slice(124, 136).toString('utf8').replace(/\0/g, '').trim();
    const size = parseInt(sizeStr, 8) || 0;
    // 文件类型
    const typeFlag = header[156];
    
    offset += 512; // 跳过header
    
    if (nameRaw && typeFlag !== 53) { // 53 = '5' = directory
      // 去掉 package/ 前缀
      const relPath = nameRaw.replace(/^package\//, '');
      const fullPath = path.join(targetDir, relPath);
      
      // 确保父目录存在
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      
      if (size > 0) {
        fs.writeFileSync(fullPath, buffer.slice(offset, offset + size));
        fileCount++;
      }
    } else if (nameRaw && typeFlag === 53) {
      const relPath = nameRaw.replace(/^package\//, '');
      fs.mkdirSync(path.join(targetDir, relPath), { recursive: true });
    }
    
    // 跳过文件内容（512字节对齐）
    offset += Math.ceil(size / 512) * 512;
  }
  
  console.log(`解压完成，共 ${fileCount} 个文件`);
  console.log('semver 已安装到:', targetDir);
  console.log('\n现在可以运行 npm --version 验证修复');
}

downloadAndExtract();

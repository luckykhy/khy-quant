// 下载完整的npm@10.2.4替换残缺版
const https = require('https');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const npmDir = path.join(__dirname, 'node-portable/node_modules/npm');
const url = 'https://registry.npmjs.org/npm/-/npm-10.2.4.tgz';

console.log('正在下载完整版 npm@10.2.4 (~7MB)，请稍候...');

function dl(u, cb) {
  https.get(u, { family: 4 }, (r) => {
    if (r.statusCode === 301 || r.statusCode === 302) return dl(r.headers.location, cb);
    const c = [];
    r.on('data', d => c.push(d));
    r.on('end', () => cb(null, Buffer.concat(c)));
    r.on('error', cb);
  }).on('error', cb);
}

dl(url, (err, buf) => {
  if (err) return console.error('下载失败:', err.message);
  console.log('下载完成，大小:', (buf.length / 1024 / 1024).toFixed(1), 'MB');
  console.log('正在解压...');

  zlib.gunzip(buf, (e, tar) => {
    if (e) return console.error('解压失败:', e);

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
        const full = path.join(npmDir, rel);
        if (type === 53) {
          fs.mkdirSync(full, { recursive: true });
        } else if (size > 0) {
          fs.mkdirSync(path.dirname(full), { recursive: true });
          fs.writeFileSync(full, tar.slice(offset, offset + size));
          count++;
        }
      }
      offset += Math.ceil(size / 512) * 512;
    }

    console.log(`解压完成，共 ${count} 个文件`);
    console.log('npm 修复完成！请运行 npm --version 验证');
  });
});

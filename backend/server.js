/**
 * KHY-Quant 量化交易系统 - 后端服务
 * Copyright (c) 2026 孔浩原 (Kong Haoyuan). All Rights Reserved.
 * 未经授权，禁止复制、修改或商业使用。
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');
const { sequelize } = require('./src/config/database');
const models = require('./src/models'); // 加载所有模型
const realtimeDataService = require('./src/services/realtimeDataService');
const notificationService = require('./src/services/notificationService');
const instrumentSyncService = require('./src/services/instrumentSyncService'); // 🔥 标的列表自动同步服务
const jwt = require('jsonwebtoken');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// 导入路由
const authRoutes = require('./src/routes/auth');
const userRoutes = require('./src/routes/user');
const strategyRoutes = require('./src/routes/strategy');
const backtestRoutes = require('./src/routes/backtest');
const marketDataRoutes = require('./src/routes/marketData');
const watchlistRoutes = require('./src/routes/watchlist');
const adminRoutes = require('./src/routes/admin');
const stockProxyRoutes = require('./src/routes/stockProxy');
const settingsRoutes = require('./src/routes/settings');
const dashboardRoutes = require('./src/routes/dashboard');
const passwordResetRoutes = require('./src/routes/passwordReset');

const tradeRoutes = require('./src/routes/trade');
const tradesRoutes = require('./src/routes/trades'); // 交易记录路由
const tradingAgentsRoutes = require('./src/routes/tradingAgents');
const aiRoutes = require('./src/routes/ai');
const announcementRoutes = require('./src/routes/announcement');
const feedbackRoutes = require('./src/routes/feedback');
const comprehensiveDataRoutes = require('./src/routes/comprehensiveData');
const marketRoutes = require('./src/routes/market'); // 市场数据路由

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });
const PORT = process.env.PORT || 8080;

// 🔥 设置服务器超时时间为3分钟（180秒），支持大量历史数据加载
server.timeout = 180000;
server.keepAliveTimeout = 180000;
server.headersTimeout = 185000; // 略大于keepAliveTimeout

// 中间件
app.use(cors({
  origin: true, // 临时允许所有来源，用于测试
  credentials: true
}));
// 🔧 修复：增加请求体大小限制，避免 413 Payload Too Large 错误
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 🔧 修复：设置响应字符编码为 UTF-8，防止中文乱码
app.use((req, res, next) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  next();
});

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/strategies', strategyRoutes);
app.use('/api/strategy', strategyRoutes); // 添加单数形式的路由别名
app.use('/api/backtest', backtestRoutes);
// app.use('/api/market', marketDataRoutes); // 已废弃,使用下面的marketRoutes
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/stock', stockProxyRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/password-reset', passwordResetRoutes);

app.use('/api/trading', tradeRoutes);
app.use('/api/trades', tradesRoutes); // 交易记录API
app.use('/api/trading-agents', tradingAgentsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/comprehensive', comprehensiveDataRoutes);
app.use('/api/comprehensive-data', comprehensiveDataRoutes); // 添加别名路由
app.use('/api/market', marketRoutes); // 市场数据路由（使用marketController）
app.use('/api/instruments', require('./src/routes/instruments')); // 标的列表路由
app.use('/api/favorites', require('./src/routes/favorites')); // 自选标的路由
app.use('/api/kline-data', require('./src/routes/klineData')); // K线数据路由
app.use('/api/cache', require('./src/routes/cache')); // 数据缓存路由
app.use('/api/instrument-sync', require('./src/routes/instrumentSync')); // 🔥 标的同步服务路由
app.use('/api/system', require('./src/routes/system')); // 🔥 系统信息路由（局域网IP等）
app.use('/api/webauthn', require('./src/routes/webauthn')); // 生物识别登录

// 🔧 临时调试：直接注册测试路由
app.get('/api/comprehensive-data/test-source/:sourceId', async (req, res) => {
  console.log('🔍 直接路由被调用:', req.params.sourceId);
  try {
    const comprehensiveDataController = require('./src/controllers/comprehensiveDataController');
    await comprehensiveDataController.testSingleSource(req, res);
  } catch (error) {
    console.error('直接路由错误:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 健康检查 - 支持两个路径
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: '量化交易系统后端运行正常',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: '量化交易系统后端运行正常',
    timestamp: new Date().toISOString()
  });
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error('错误:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || '服务器内部错误',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// WebSocket连接处理
wss.on('connection', (ws, req) => {
  console.log('新的WebSocket连接');
  
  const subscriptions = new Set();
  let userId = null;
  let userRole = null;
  let isAuthenticated = false;

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      
      // 处理认证
      if (data.type === 'auth') {
        try {
          const token = data.token;
          if (!token) {
            ws.send(JSON.stringify({
              type: 'auth_error',
              message: '缺少认证令牌'
            }));
            return;
          }

          const decoded = jwt.verify(token, process.env.JWT_SECRET);
          userId = decoded.userId;
          
          // 获取用户信息
          models.User.findByPk(userId).then(user => {
            if (user && user.status === 'active') {
              userRole = user.role;
              isAuthenticated = true;
              
              // 注册到通知服务
              notificationService.registerConnection(ws, userId, userRole);
              
              ws.send(JSON.stringify({
                type: 'auth_success',
                message: '认证成功',
                userId: userId,
                role: userRole
              }));

              console.log(`WebSocket用户认证成功: ${user.username} (${userRole})`);
            } else {
              ws.send(JSON.stringify({
                type: 'auth_error',
                message: '用户不存在或已被禁用'
              }));
            }
          }).catch(error => {
            console.error('WebSocket认证查询用户失败:', error);
            ws.send(JSON.stringify({
              type: 'auth_error',
              message: '认证失败'
            }));
          });
        } catch (error) {
          console.error('WebSocket认证失败:', error);
          ws.send(JSON.stringify({
            type: 'auth_error',
            message: '认证令牌无效'
          }));
        }
        return;
      }

      // 需要认证的操作
      if (!isAuthenticated) {
        ws.send(JSON.stringify({
          type: 'error',
          message: '请先进行认证'
        }));
        return;
      }
      
      if (data.type === 'subscribe') {
        // 订阅实时数据
        const symbol = data.symbol;
        subscriptions.add(symbol);
        realtimeDataService.subscribe(symbol, ws);
        
        ws.send(JSON.stringify({
          type: 'subscribed',
          symbol,
          message: `已订阅 ${symbol} 的实时数据`
        }));
      } else if (data.type === 'unsubscribe') {
        // 取消订阅
        const symbol = data.symbol;
        subscriptions.delete(symbol);
        realtimeDataService.unsubscribe(symbol, ws);
        
        ws.send(JSON.stringify({
          type: 'unsubscribed',
          symbol,
          message: `已取消订阅 ${symbol}`
        }));
      } else if (data.type === 'ping') {
        // 心跳检测
        ws.send(JSON.stringify({
          type: 'pong',
          timestamp: new Date().toISOString()
        }));
      } else if (data.type === 'get_stats' && userRole === 'admin') {
        // 管理员获取连接统计
        const stats = notificationService.getStats();
        ws.send(JSON.stringify({
          type: 'stats',
          data: stats
        }));
      }
    } catch (error) {
      console.error('WebSocket消息处理错误:', error);
      ws.send(JSON.stringify({
        type: 'error',
        message: error.message
      }));
    }
  });

  ws.on('close', () => {
    console.log('WebSocket连接关闭');
    // 清理所有订阅
    subscriptions.forEach(symbol => {
      realtimeDataService.unsubscribe(symbol, ws);
    });
    subscriptions.clear();
  });

  ws.on('error', (error) => {
    console.error('WebSocket错误:', error);
  });

  // 发送欢迎消息
  ws.send(JSON.stringify({
    type: 'connected',
    message: '已连接到实时服务，请进行认证'
  }));
});

// 🔧 自动启动 PostgreSQL 服务
async function autoStartPostgreSQL() {
  return new Promise((resolve) => {
    try {
      console.log('🔍 检查 PostgreSQL 服务状态...');
      
      // 可能的 PostgreSQL 安装路径
      const possiblePaths = [
        'D:\\Program Files\\PostgreSQL\\18',
        'C:\\Program Files\\PostgreSQL\\18',
        'D:\\Program Files\\PostgreSQL\\17',
        'C:\\Program Files\\PostgreSQL\\17',
        'D:\\Program Files\\PostgreSQL\\16',
        'C:\\Program Files\\PostgreSQL\\16',
        'C:\\Program Files (x86)\\PostgreSQL\\18',
        'C:\\Program Files (x86)\\PostgreSQL\\17'
      ];
      
      let pgPath = null;
      let pgData = null;
      
      // 查找 PostgreSQL 安装路径
      for (const basePath of possiblePaths) {
        const pgCtlPath = path.join(basePath, 'bin', 'pg_ctl.exe');
        const dataPath = path.join(basePath, 'data');
        if (fs.existsSync(pgCtlPath) && fs.existsSync(dataPath)) {
          pgPath = path.join(basePath, 'bin', 'pg_ctl.exe');
          pgData = dataPath;
          console.log(`✓ 找到 PostgreSQL: ${basePath}`);
          break;
        }
      }
      
      if (!pgPath) {
        console.log('⚠️ PostgreSQL 未安装或未找到，跳过自动启动');
        resolve();
        return;
      }
      
      // 检查服务状态
      const checkProcess = spawn(pgPath, ['status', '-D', pgData], {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true
      });
      
      let checkResolved = false;
      
      checkProcess.on('exit', (code) => {
        if (checkResolved) return;
        checkResolved = true;
        
        if (code === 0) {
          console.log('✓ PostgreSQL 服务已在运行');
          resolve();
        } else {
          console.log('🚀 正在启动 PostgreSQL 服务...');
          
          // 启动 PostgreSQL
          const startProcess = spawn(pgPath, ['start', '-D', pgData], {
            stdio: ['pipe', 'pipe', 'pipe'],
            windowsHide: true
          });
          
          let startResolved = false;
          
          startProcess.on('exit', (startCode) => {
            if (startResolved) return;
            startResolved = true;
            
            if (startCode === 0) {
              console.log('✓ PostgreSQL 服务启动成功');
              // 等待服务完全启动
              setTimeout(() => resolve(), 3000);
            } else {
              console.log('⚠️ PostgreSQL 服务启动失败，但继续运行');
              resolve();
            }
          });
          
          startProcess.on('error', (error) => {
            if (!startResolved) {
              console.error('PostgreSQL 启动错误:', error.message);
              startResolved = true;
              resolve();
            }
          });
          
          // 30秒超时
          setTimeout(() => {
            if (!startResolved) {
              console.log('⏰ PostgreSQL 启动超时，但继续运行');
              startResolved = true;
              resolve();
            }
          }, 30000);
        }
      });
      
      checkProcess.on('error', (error) => {
        if (!checkResolved) {
          console.error('PostgreSQL 状态检查错误:', error.message);
          checkResolved = true;
          resolve();
        }
      });
      
      // 10秒超时
      setTimeout(() => {
        if (!checkResolved) {
          console.log('⏰ PostgreSQL 状态检查超时，尝试直接启动');
          checkResolved = true;
          
          // 直接尝试启动
          const directStartProcess = spawn(pgPath, ['start', '-D', pgData], {
            stdio: ['pipe', 'pipe', 'pipe'],
            windowsHide: true
          });
          
          directStartProcess.on('exit', () => {
            setTimeout(() => resolve(), 3000);
          });
          
          directStartProcess.on('error', () => {
            resolve();
          });
        }
      }, 10000);
      
    } catch (error) {
      console.error('自动启动 PostgreSQL 失败:', error.message);
      resolve(); // 即使失败也继续
    }
  });
}

// 启动服务器
async function startServer() {
  try {
    // 🔧 新增：自动启动 PostgreSQL 服务
    if (process.env.DB_TYPE !== 'sqlite') {
      await autoStartPostgreSQL();
    }
    
    // 🔧 修复：增加数据库连接重试逻辑
    const maxRetries = parseInt(process.env.DB_RETRY_ATTEMPTS) || 10;
    const retryDelay = parseInt(process.env.DB_RETRY_DELAY) || 3000;
    
    let dbConnected = false;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔄 尝试连接数据库 (${attempt}/${maxRetries})...`);
        await sequelize.authenticate();
        console.log('✓ 数据库连接成功');
        dbConnected = true;
        break;
      } catch (error) {
        console.log(`❌ 数据库连接失败 (${attempt}/${maxRetries}):`, error.message);
        
        if (attempt < maxRetries) {
          console.log(`⏳ ${retryDelay/1000}秒后重试...`);
          await new Promise(resolve => setTimeout(resolve, retryDelay));
        } else {
          console.error('✗ 数据库连接最终失败，但服务器将继续启动');
          // 不抛出错误，让服务器继续启动
        }
      }
    }

    // 同步数据库模型（开发环境）
    if (dbConnected && process.env.NODE_ENV === 'development') {
      try {
        // 注意：force: true 会删除所有数据！生产环境请使用 false
        await sequelize.sync({ force: false });
        console.log('✓ 数据库模型同步完成');
      } catch (error) {
        console.log('⚠️ 数据库模型同步失败:', error.message);
      }
    }

    // 🔄 启动标的数据自动更新服务
    if (dbConnected) {
      const instrumentService = require('./src/services/instrumentService');
      const cron = require('node-cron');
      
      // 启动时立即同步一次
      console.log('🔄 启动标的数据同步服务...');
      instrumentService.syncInstrumentsFromAData()
        .then(result => {
          console.log(`✅ 标的数据同步完成: ${result.successCount}个成功, ${result.failCount}个失败`);
        })
        .catch(error => {
          console.error('❌ 标的数据同步失败:', error.message);
        });
      
      // 设置定时更新 - 每天凌晨2点更新
      cron.schedule('0 2 * * *', async () => {
        console.log('🔄 定时同步标的数据...');
        try {
          const result = await instrumentService.syncInstrumentsFromAData();
          console.log(`✅ 定时同步完成: ${result.successCount}个成功, ${result.failCount}个失败`);
        } catch (error) {
          console.error('❌ 定时同步失败:', error.message);
        }
      });
      
      console.log('✅ 标的数据自动更新服务已启动 (每天凌晨2点更新)');
      
      // 🔥 设置定时保存K线数据 - 每天凌晨3点保存
      const cacheController = require('./src/controllers/cacheController');
      const comprehensiveDataService = require('./src/services/comprehensiveDataService');
      
      cron.schedule('0 3 * * *', async () => {
        console.log('\n🔄 定时保存K线数据到数据库...');
        try {
          // 获取所有活跃的标的
          const instruments = await instrumentService.getInstruments({ 
            status: 'active',
            limit: 100 // 每次保存前100个最重要的标的
          });
          
          console.log(`📊 准备保存 ${instruments.length} 个标的的K线数据...`);
          
          let successCount = 0;
          let failCount = 0;
          
          for (const inst of instruments) {
            try {
              // 保存日线数据
              const klineData = await comprehensiveDataService.getComprehensiveData(inst.symbol, {
                period: 'daily',
                limit: 500 // 保存最近500条
              });
              
              if (klineData && klineData.kline && klineData.kline.length > 0) {
                const klineDataService = require('./src/services/klineDataService');
                await klineDataService.saveKlineData(
                  inst.symbol,
                  inst.name,
                  'daily',
                  klineData.kline
                );
                successCount++;
                console.log(`  ✅ ${inst.symbol} ${inst.name}: ${klineData.kline.length}条`);
              } else {
                failCount++;
                console.log(`  ⚠️ ${inst.symbol} ${inst.name}: 无数据`);
              }
              
              // 避免请求过快,等待100ms
              await new Promise(resolve => setTimeout(resolve, 100));
            } catch (error) {
              failCount++;
              console.error(`  ❌ ${inst.symbol} ${inst.name}: ${error.message}`);
            }
          }
          
          console.log(`\n✅ 定时保存完成: 成功${successCount}, 失败${failCount}`);
        } catch (error) {
          console.error('❌ 定时保存失败:', error.message);
        }
      });
      
      console.log('✅ K线数据自动保存服务已启动 (每天凌晨3点保存)');
    }

    // 🔥 启动标的列表自动同步服务
    console.log('\n📊 启动标的列表自动同步服务...');
    instrumentSyncService.start();

    // 启动HTTP服务器 - 监听所有网络接口以支持局域网访问
    server.listen(PORT, '0.0.0.0', () => {
      const os = require('os');
      const networkInterfaces = os.networkInterfaces();
      const localIPs = [];
      
      // 获取所有本地IP地址
      Object.keys(networkInterfaces).forEach(interfaceName => {
        networkInterfaces[interfaceName].forEach(iface => {
          if (iface.family === 'IPv4' && !iface.internal) {
            localIPs.push(iface.address);
          }
        });
      });
      
      console.log('\n========================================');
      console.log('  量化交易系统后端启动成功！');
      console.log(`  本地访问: http://localhost:${PORT}`);
      if (localIPs.length > 0) {
        console.log(`  局域网访问: http://${localIPs[0]}:${PORT}`);
        localIPs.slice(1).forEach(ip => {
          console.log(`             http://${ip}:${PORT}`);
        });
      }
      console.log(`  WebSocket: ws://localhost:${PORT}`);
      console.log(`  健康检查: http://localhost:${PORT}/health`);
      console.log(`  数据库状态: ${dbConnected ? '✅ 已连接' : '❌ 未连接'}`);
      console.log('========================================\n');
    });
  } catch (error) {
    console.error('✗ 服务器启动失败:', error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGTERM', () => {
  console.log('收到SIGTERM信号，正在关闭服务器...');
  realtimeDataService.cleanup();
  notificationService.cleanup();
  instrumentSyncService.stop(); // 🔥 停止标的同步服务
  server.close(() => {
    console.log('服务器已关闭');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n收到SIGINT信号，正在关闭服务器...');
  realtimeDataService.cleanup();
  notificationService.cleanup();
  server.close(() => {
    console.log('服务器已关闭');
    process.exit(0);
  });
});

startServer();
 

const express = require('express');
const router = express.Router();
const SystemSettingService = require('../services/systemSettingService');

// 获取公开的系统设置（无需认证）
router.get('/public', async (req, res) => {
  try {
    const { category } = req.query;
    const settings = await SystemSettingService.getAllSettings({ 
      category, 
      isPublic: true 
    });

    res.json({
      success: true,
      data: settings,
      message: '获取公开设置成功'
    });
  } catch (error) {
    console.error('获取公开设置失败:', error);
    res.status(500).json({
      success: false,
      message: '获取公开设置失败',
      error: error.message
    });
  }
});

// 获取单个公开设置
router.get('/public/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const value = await SystemSettingService.getSetting(key);

    if (value === null) {
      return res.status(404).json({
        success: false,
        message: '设置项不存在'
      });
    }

    res.json({
      success: true,
      data: { key, value },
      message: '获取设置成功'
    });
  } catch (error) {
    console.error('获取设置失败:', error);
    res.status(500).json({
      success: false,
      message: '获取设置失败',
      error: error.message
    });
  }
});

// Admin: update a single setting by key
router.put('/:key', async (req, res) => {
  try {
    const { authenticateToken, requireAdmin } = require('../middleware/auth');
    // Inline middleware execution
    await new Promise((resolve, reject) => {
      authenticateToken(req, res, (err) => err ? reject(err) : resolve());
    });
    await new Promise((resolve, reject) => {
      requireAdmin(req, res, (err) => err ? reject(err) : resolve());
    });

    const { key } = req.params;
    const { value, type, category, description } = req.body;

    if (value === undefined) {
      return res.status(400).json({ success: false, message: 'Missing value' });
    }

    const result = await SystemSettingService.setSetting(key, value, {
      type: type || 'string',
      category: category || 'general',
      description: description || '',
      isPublic: true
    });

    res.json({ success: true, data: { key, value: result }, message: 'Setting updated' });
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      return; // Response already sent by middleware
    }
    console.error('Update setting failed:', error);
    res.status(500).json({ success: false, message: 'Update setting failed', error: error.message });
  }
});

module.exports = router;
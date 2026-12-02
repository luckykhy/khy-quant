const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const { Sequelize } = require('sequelize');
const { User } = require('../models');
const { authMiddleware } = require('../middleware/auth');
const UserLogService = require('../services/userLogService');
const { Op } = Sequelize;

// 获取客户端IP地址
const getClientIP = (req) => {
  return req.headers['x-forwarded-for'] || 
         req.connection.remoteAddress || 
         req.socket.remoteAddress ||
         (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
         '127.0.0.1';
};

// 生成JWT Token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// 用户注册
router.post('/register', [
  body('username').trim().isLength({ min: 3, max: 50 }).withMessage('用户名长度必须在3-50个字符之间'),
  body('email').isEmail().withMessage('请输入有效的邮箱地址'),
  body('password').isLength({ min: 6 }).withMessage('密码长度至少6个字符')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: '输入验证失败',
        errors: errors.array()
      });
    }

    const { username, email, password, securityQuestion, securityAnswer } = req.body;

    // 检查用户是否已存在
    const existingUser = await User.findOne({
      where: {
        [Op.or]: [{ username }, { email }]
      }
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: '用户名或邮箱已被注册'
      });
    }

    // 创建新用户数据
    const userData = {
      username,
      email,
      password
    };

    // 如果提供了密保问题，添加到用户数据中
    if (securityQuestion && securityAnswer) {
      userData.securityQuestion = securityQuestion;
      userData.securityAnswer = securityAnswer;
    }

    // 创建新用户
    const user = await User.create(userData);

    // 记录注册日志
    await UserLogService.logUserAction({
      userId: user.id,
      username: user.username,
      action: 'register',
      actionDescription: '用户注册',
      ipAddress: getClientIP(req),
      userAgent: req.headers['user-agent'],
      status: 'success',
      details: {
        email: user.email,
        registrationTime: new Date()
      }
    });

    // 生成token
    const token = generateToken(user.id);

    res.status(201).json({
      success: true,
      message: '注册成功',
      data: {
        user: user.toJSON(),
        token
      }
    });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({
      success: false,
      message: '注册失败',
      error: error.message
    });
  }
});

// 用户登录
router.post('/login', [
  body('username').notEmpty().withMessage('请输入用户名'),
  body('password').notEmpty().withMessage('请输入密码')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: '输入验证失败',
        errors: errors.array()
      });
    }

    const { username, password } = req.body;

    // 查找用户（支持用户名或邮箱登录）
    const user = await User.findOne({
      where: {
        [Op.or]: [
          { username },
          { email: username }
        ]
      }
    });

    if (!user) {
      // 记录登录失败日志
      await UserLogService.logUserAction({
        userId: 0,
        username: username,
        action: 'login',
        actionDescription: '登录失败 - 用户不存在',
        ipAddress: getClientIP(req),
        userAgent: req.headers['user-agent'],
        status: 'failed',
        details: {
          reason: 'user_not_found',
          attemptedUsername: username
        }
      });

      return res.status(401).json({
        success: false,
        message: '用户名或密码错误'
      });
    }

    // 验证密码
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      // 记录登录失败日志
      await UserLogService.logUserAction({
        userId: user.id,
        username: user.username,
        action: 'login',
        actionDescription: '登录失败 - 密码错误',
        ipAddress: getClientIP(req),
        userAgent: req.headers['user-agent'],
        status: 'failed',
        details: {
          reason: 'invalid_password',
          userId: user.id
        }
      });

      return res.status(401).json({
        success: false,
        message: '用户名或密码错误'
      });
    }

    // 更新最后登录时间
    await user.update({ lastLoginAt: new Date() });

    // 记录登录成功日志
    await UserLogService.logUserAction({
      userId: user.id,
      username: user.username,
      action: 'login',
      actionDescription: '用户登录成功',
      ipAddress: getClientIP(req),
      userAgent: req.headers['user-agent'],
      status: 'success',
      details: {
        loginTime: new Date(),
        userRole: user.role
      }
    });

    // Trigger daily instrument sync on first login of the day
    try {
      const instrumentSyncService = require('../services/instrumentSyncService');
      instrumentSyncService.onLogin().catch(() => {});
    } catch { /* ignore */ }

    // 生成token
    const token = generateToken(user.id);

    res.json({
      success: true,
      message: '登录成功',
      data: {
        user: user.toJSON(),
        token
      }
    });
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({
      success: false,
      message: '登录失败',
      error: error.message
    });
  }
});

// 获取当前用户信息
router.get('/me', authMiddleware, async (req, res) => {
  try {
    res.json({
      success: true,
      data: req.user.toJSON()
    });
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({
      success: false,
      message: '获取用户信息失败',
      error: error.message
    });
  }
});

// 用户退出登录
router.post('/logout', authMiddleware, async (req, res) => {
  try {
    // 记录退出登录日志
    await UserLogService.logUserAction({
      userId: req.user.id,
      username: req.user.username,
      action: 'logout',
      actionDescription: '用户退出登录',
      ipAddress: getClientIP(req),
      userAgent: req.headers['user-agent'],
      status: 'success',
      details: {
        logoutTime: new Date()
      }
    });

    res.json({
      success: true,
      message: '退出登录成功'
    });
  } catch (error) {
    console.error('退出登录错误:', error);
    res.status(500).json({
      success: false,
      message: '退出登录失败',
      error: error.message
    });
  }
});

// 修改密码
router.post('/change-password', [
  body('currentPassword').notEmpty().withMessage('请输入当前密码'),
  body('newPassword').isLength({ min: 6 }).withMessage('新密码长度至少6个字符'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.newPassword) {
      throw new Error('确认密码与新密码不匹配');
    }
    return true;
  })
], authMiddleware, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: '输入验证失败',
        errors: errors.array()
      });
    }

    const { currentPassword, newPassword } = req.body;

    // 验证当前密码
    const isCurrentPasswordValid = await req.user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      // 记录密码修改失败日志
      await UserLogService.logUserAction({
        userId: req.user.id,
        username: req.user.username,
        action: 'password_change',
        actionDescription: '密码修改失败 - 当前密码错误',
        ipAddress: getClientIP(req),
        userAgent: req.headers['user-agent'],
        status: 'failed',
        details: {
          reason: 'invalid_current_password'
        }
      });

      return res.status(400).json({
        success: false,
        message: '当前密码错误'
      });
    }

    // 检查新密码是否与当前密码相同
    const isSamePassword = await req.user.comparePassword(newPassword);
    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: '新密码不能与当前密码相同'
      });
    }

    // 更新密码
    await req.user.update({ password: newPassword });

    // 记录密码修改成功日志
    await UserLogService.logUserAction({
      userId: req.user.id,
      username: req.user.username,
      action: 'password_change',
      actionDescription: '用户修改密码成功',
      ipAddress: getClientIP(req),
      userAgent: req.headers['user-agent'],
      status: 'success',
      details: {
        changeTime: new Date()
      }
    });

    res.json({
      success: true,
      message: '密码修改成功'
    });
  } catch (error) {
    console.error('修改密码错误:', error);
    res.status(500).json({
      success: false,
      message: '修改密码失败',
      error: error.message
    });
  }
});

module.exports = router;

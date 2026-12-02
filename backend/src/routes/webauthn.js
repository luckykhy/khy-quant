/**
 * WebAuthn 路由 - 支持浏览器原生生物识别（Windows Hello 人脸/指纹、Touch ID）
 *
 * 流程：
 *   注册：/register-options → 前端调用 navigator.credentials.create() → /register-verify
 *   登录：/login-options    → 前端调用 navigator.credentials.get()    → /login-verify
 *
 * 注意：WebAuthn 要求 HTTPS 或 localhost，开发环境 localhost 可直接使用。
 */
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { authMiddleware } = require('../middleware/auth');

const RP_ID   = 'localhost';          // 生产环境改为实际域名
const RP_NAME = 'KHY-Quant 量化交易系统';
const ORIGIN  = 'http://localhost:8080';

// 内存存储 challenge（生产环境应用 Redis/Session）
const challengeStore = new Map();

// ── 工具函数 ──────────────────────────────────────────────────────────────────

function bufToB64(buf) {
  return Buffer.from(buf).toString('base64url');
}

function b64ToBuf(str) {
  return Buffer.from(str, 'base64url');
}

function randomChallenge() {
  const buf = Buffer.alloc(32);
  for (let i = 0; i < 32; i++) buf[i] = Math.floor(Math.random() * 256);
  return buf;
}

// 解析 CBOR 编码的 authenticatorData（简化版，只取 counter 和 credentialId）
function parseAuthData(authDataBuf) {
  let offset = 0;
  const rpIdHash  = authDataBuf.slice(offset, offset + 32); offset += 32;
  const flags     = authDataBuf[offset]; offset += 1;
  const counter   = authDataBuf.readUInt32BE(offset); offset += 4;

  const AT_FLAG = 0x40; // attestedCredentialData present
  let credentialId = null;
  let publicKeyBytes = null;

  if (flags & AT_FLAG) {
    offset += 16; // aaguid
    const credIdLen = authDataBuf.readUInt16BE(offset); offset += 2;
    credentialId = authDataBuf.slice(offset, offset + credIdLen); offset += credIdLen;
    publicKeyBytes = authDataBuf.slice(offset); // COSE key（存原始 bytes）
  }

  return { rpIdHash, flags, counter, credentialId, publicKeyBytes };
}

// ── 注册：获取 options（需要已登录） ─────────────────────────────────────────

router.post('/register-options', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    const challenge = randomChallenge();
    challengeStore.set(`reg_${user.id}`, { challenge, ts: Date.now() });

    res.json({
      success: true,
      options: {
        challenge: bufToB64(challenge),
        rp: { id: RP_ID, name: RP_NAME },
        user: {
          id: bufToB64(Buffer.from(String(user.id))),
          name: user.email,
          displayName: user.username
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7  },  // ES256
          { type: 'public-key', alg: -257 }  // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',   // 只用设备内置（Windows Hello / Touch ID）
          userVerification: 'required',
          residentKey: 'preferred'
        },
        timeout: 60000,
        attestation: 'none'
      }
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── 注册：验证并保存 credential ───────────────────────────────────────────────

router.post('/register-verify', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    const { id, rawId, response: credResponse } = req.body;

    const stored = challengeStore.get(`reg_${user.id}`);
    if (!stored || Date.now() - stored.ts > 120000) {
      return res.status(400).json({ success: false, message: 'challenge 已过期，请重试' });
    }
    challengeStore.delete(`reg_${user.id}`);

    // 解析 clientDataJSON
    const clientData = JSON.parse(Buffer.from(credResponse.clientDataJSON, 'base64url').toString());
    if (clientData.type !== 'webauthn.create') {
      return res.status(400).json({ success: false, message: 'clientData type 错误' });
    }
    if (clientData.challenge !== bufToB64(stored.challenge)) {
      return res.status(400).json({ success: false, message: 'challenge 不匹配' });
    }
    if (!clientData.origin.startsWith('http://localhost') && clientData.origin !== ORIGIN) {
      return res.status(400).json({ success: false, message: 'origin 不匹配' });
    }

    // 解析 authenticatorData
    const authDataBuf = Buffer.from(credResponse.authenticatorData, 'base64url');
    const { counter, credentialId, publicKeyBytes } = parseAuthData(authDataBuf);

    if (!credentialId) {
      return res.status(400).json({ success: false, message: '未获取到 credentialId' });
    }

    // 保存到数据库
    await user.update({
      webauthnCredentialId: bufToB64(credentialId),
      webauthnPublicKey:    publicKeyBytes ? publicKeyBytes.toString('base64') : '',
      webauthnCounter:      counter
    });

    res.json({ success: true, message: '生物识别绑定成功' });
  } catch (e) {
    console.error('WebAuthn register-verify error:', e);
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── 登录：获取 options ────────────────────────────────────────────────────────

router.post('/login-options', async (req, res) => {
  try {
    const { username } = req.body;

    // 查找用户
    const { Op } = require('sequelize');
    const user = await User.findOne({
      where: { [Op.or]: [{ username }, { email: username }] }
    });

    if (!user || !user.webauthnCredentialId) {
      return res.status(400).json({ success: false, message: '该账号未绑定生物识别，请先用密码登录后绑定' });
    }

    const challenge = randomChallenge();
    challengeStore.set(`auth_${user.id}`, { challenge, ts: Date.now() });

    res.json({
      success: true,
      userId: user.id,
      options: {
        challenge: bufToB64(challenge),
        rpId: RP_ID,
        allowCredentials: [{
          type: 'public-key',
          id: user.webauthnCredentialId,
          transports: ['internal']
        }],
        userVerification: 'required',
        timeout: 60000
      }
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── 登录：验证 assertion ──────────────────────────────────────────────────────

router.post('/login-verify', async (req, res) => {
  try {
    const { userId, response: credResponse } = req.body;

    const user = await User.findByPk(userId);
    if (!user || !user.webauthnCredentialId) {
      return res.status(400).json({ success: false, message: '用户不存在或未绑定生物识别' });
    }

    const stored = challengeStore.get(`auth_${userId}`);
    if (!stored || Date.now() - stored.ts > 120000) {
      return res.status(400).json({ success: false, message: 'challenge 已过期，请重试' });
    }
    challengeStore.delete(`auth_${userId}`);

    // 验证 clientDataJSON
    const clientData = JSON.parse(Buffer.from(credResponse.clientDataJSON, 'base64url').toString());
    if (clientData.type !== 'webauthn.get') {
      return res.status(400).json({ success: false, message: 'clientData type 错误' });
    }
    if (clientData.challenge !== bufToB64(stored.challenge)) {
      return res.status(400).json({ success: false, message: 'challenge 不匹配' });
    }
    if (!clientData.origin.startsWith('http://localhost') && clientData.origin !== ORIGIN) {
      return res.status(400).json({ success: false, message: 'origin 不匹配' });
    }

    // 验证 authenticatorData counter（防重放）
    const authDataBuf = Buffer.from(credResponse.authenticatorData, 'base64url');
    const { counter } = parseAuthData(authDataBuf);
    const storedCounter = parseInt(user.webauthnCounter) || 0;

    if (counter <= storedCounter && storedCounter !== 0) {
      return res.status(400).json({ success: false, message: '认证计数器异常，可能存在重放攻击' });
    }

    // 更新 counter 和登录时间
    await user.update({ webauthnCounter: counter, lastLoginAt: new Date() });

    // 签发 JWT
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });

    res.json({
      success: true,
      message: '生物识别登录成功',
      data: { user: user.toJSON(), token }
    });
  } catch (e) {
    console.error('WebAuthn login-verify error:', e);
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── 解绑 ──────────────────────────────────────────────────────────────────────

router.post('/unbind', authMiddleware, async (req, res) => {
  try {
    await req.user.update({
      webauthnCredentialId: null,
      webauthnPublicKey: null,
      webauthnCounter: 0
    });
    res.json({ success: true, message: '生物识别已解绑' });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── 查询绑定状态 ──────────────────────────────────────────────────────────────

router.get('/status', authMiddleware, async (req, res) => {
  res.json({
    success: true,
    bound: !!req.user.webauthnCredentialId
  });
});

module.exports = router;

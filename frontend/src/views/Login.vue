<template>
  <div class="login-bg" ref="bgRef">
    <!-- 星辰粒子画布 -->
    <canvas ref="canvasRef" class="star-canvas" />

    <!-- 蝴蝶群 -->
    <div class="butterfly-layer">
      <div v-for="b in butterflies" :key="b.id" class="butterfly" :style="b.style">
        <svg viewBox="0 0 60 40" xmlns="http://www.w3.org/2000/svg">
          <ellipse class="wing left" cx="15" cy="20" rx="14" ry="10" :fill="b.color" opacity="0.85"/>
          <ellipse class="wing right" cx="45" cy="20" rx="14" ry="10" :fill="b.color" opacity="0.85"/>
          <ellipse cx="30" cy="20" rx="3" ry="8" fill="#5a3e1b"/>
        </svg>
      </div>
    </div>

    <!-- 登录卡片 -->
    <div class="login-card" :class="{ shake: shaking }">
      <div class="card-title">
        <span class="title-icon">📈</span>
        <h2>量化交易系统</h2>
        <p>KHY-Quant · 智能量化平台</p>
      </div>

      <!-- 登录方式 Tab -->
      <div class="login-tabs">
        <button :class="['tab', { active: mode === 'password' }]" @click="mode = 'password'">密码登录</button>
        <button :class="['tab', { active: mode === 'face' }]" @click="switchFace">人脸识别</button>
        <button :class="['tab', { active: mode === 'qr' }]" @click="switchQR">扫码登录</button>
      </div>

      <!-- 密码登录 -->
      <div v-if="mode === 'password'" class="form-area">
        <div class="input-wrap">
          <span class="input-icon">👤</span>
          <input v-model="form.username" placeholder="用户名或邮箱" @keyup.enter="handleLogin" />
        </div>
        <div class="input-wrap">
          <span class="input-icon">🔒</span>
          <input v-model="form.password" :type="showPwd ? 'text' : 'password'" placeholder="密码" @keyup.enter="handleLogin" />
          <span class="eye-btn" @click="showPwd = !showPwd">{{ showPwd ? '🙈' : '👁️' }}</span>
        </div>
        <button class="login-btn" :class="{ loading }" @click="handleLogin" :disabled="loading">
          <span v-if="!loading">登 录</span>
          <span v-else class="spinner" />
        </button>
        <div class="form-links">
          <router-link to="/forgot-password">忘记密码？</router-link>
          <router-link to="/register">立即注册</router-link>
        </div>
      </div>

      <!-- 生物识别登录（WebAuthn） -->
      <div v-if="mode === 'face'" class="face-area">
        <!-- 未绑定：需要先输入账号 -->
        <div v-if="bioStep === 'input'" class="bio-input">
          <div class="bio-icon">🪪</div>
          <p class="bio-desc">使用 Windows Hello 人脸 / 指纹登录</p>
          <div class="input-wrap">
            <span class="input-icon">👤</span>
            <input v-model="bioUsername" placeholder="请输入用户名或邮箱" @keyup.enter="startBioLogin" />
          </div>
          <button class="login-btn secondary" :class="{ loading: bioLoading }" @click="startBioLogin" :disabled="bioLoading">
            <span v-if="!bioLoading">启动生物识别</span>
            <span v-else class="spinner" />
          </button>
          <p class="face-tip">💡 首次使用请先用密码登录，然后在登录页绑定生物识别</p>
        </div>

        <!-- 验证中 -->
        <div v-if="bioStep === 'verifying'" class="bio-verifying">
          <div class="bio-anim">
            <div class="bio-ring" />
            <div class="bio-ring ring2" />
            <span class="bio-emoji">{{ bioEmoji }}</span>
          </div>
          <p class="bio-status-text">{{ bioStatusText }}</p>
        </div>

        <!-- 成功 -->
        <div v-if="bioStep === 'success'" class="bio-verifying">
          <div class="bio-anim success">
            <span class="bio-emoji">✅</span>
          </div>
          <p class="bio-status-text success-text">验证成功，正在跳转...</p>
        </div>

        <!-- 失败 -->
        <div v-if="bioStep === 'error'" class="bio-verifying">
          <div class="bio-anim error">
            <span class="bio-emoji">❌</span>
          </div>
          <p class="bio-status-text error-text">{{ bioError }}</p>
          <button class="login-btn" style="margin-top:12px" @click="bioStep = 'input'">重试</button>
        </div>
      </div>

      <!-- 扫码登录 -->
      <div v-if="mode === 'qr'" class="qr-area">
        <div class="qr-wrap">
          <canvas ref="qrCanvasRef" class="qr-canvas" />
          <div class="qr-scan-line" />
          <div v-if="qrExpired" class="qr-expired" @click="refreshQR">
            <span>🔄</span><br>二维码已过期<br>点击刷新
          </div>
        </div>
        <p class="qr-hint">使用手机 App 扫码登录</p>
        <div class="qr-countdown">
          <span>二维码有效期：</span>
          <span class="countdown" :class="{ warn: qrSeconds < 30 }">{{ qrSeconds }}s</span>
        </div>
        <p class="face-tip">⚠️ 扫码登录为演示功能，实际部署需接入移动端 App</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'
import QRCode from 'qrcode'

const router = useRouter()
const userStore = useUserStore()

// ── 状态 ──────────────────────────────────────────────
const mode = ref('password')
const loading = ref(false)
const shaking = ref(false)
const showPwd = ref(false)
const form = reactive({ username: '', password: '' })

// ── 画布 & 动画 ───────────────────────────────────────
const canvasRef = ref(null)
const bgRef = ref(null)
let animFrame = null
let stars = []

function initStars() {
  const c = canvasRef.value
  if (!c) return
  c.width = window.innerWidth
  c.height = window.innerHeight
  stars = Array.from({ length: 180 }, () => ({
    x: Math.random() * c.width,
    y: Math.random() * c.height,
    r: Math.random() * 1.8 + 0.3,
    vx: (Math.random() - 0.5) * 0.3,
    vy: (Math.random() - 0.5) * 0.3,
    alpha: Math.random(),
    da: (Math.random() - 0.5) * 0.01
  }))
}

function drawStars() {
  const c = canvasRef.value
  if (!c) return
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, c.width, c.height)
  for (const s of stars) {
    s.x += s.vx; s.y += s.vy
    s.alpha += s.da
    if (s.alpha > 1 || s.alpha < 0) s.da *= -1
    if (s.x < 0) s.x = c.width
    if (s.x > c.width) s.x = 0
    if (s.y < 0) s.y = c.height
    if (s.y > c.height) s.y = 0
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(255,220,120,${Math.max(0, Math.min(1, s.alpha))})`
    ctx.fill()
  }
  animFrame = requestAnimationFrame(drawStars)
}

// ── 蝴蝶 ─────────────────────────────────────────────
const COLORS = ['#f9d423', '#f7971e', '#a8edea', '#fed6e3', '#c3cfe2', '#e0c3fc']
const butterflies = ref(
  Array.from({ length: 12 }, (_, i) => ({
    id: i,
    color: COLORS[i % COLORS.length],
    style: {
      left: Math.random() * 90 + '%',
      top: Math.random() * 80 + '%',
      animationDuration: (4 + Math.random() * 6) + 's',
      animationDelay: (Math.random() * 5) + 's',
      transform: `scale(${0.5 + Math.random() * 0.8})`
    }
  }))
)

// ── 密码登录 ──────────────────────────────────────────
async function handleLogin() {
  if (!form.username || !form.password) {
    triggerShake(); ElMessage.warning('请填写账号和密码'); return
  }
  loading.value = true
  try {
    const res = await userStore.loginUser(form)
    ElMessage.success('登录成功')
    // 检查是否已绑定生物识别，未绑定则提示
    const token = userStore.token
    if (token && window.PublicKeyCredential) {
      const statusRes = await fetch('/api/webauthn/status', {
        headers: { 'Authorization': `Bearer ${token}` }
      }).then(r => r.json()).catch(() => null)
      if (statusRes && !statusRes.bound) {
        ElMessage({
          message: '是否绑定 Windows Hello 生物识别登录？',
          type: 'info',
          duration: 0,
          showClose: true,
          dangerouslyUseHTMLString: true,
          customClass: 'bind-bio-msg',
          onClose: () => {}
        })
        // 给用户 1.5 秒看到提示后跳转，如需绑定可在个人设置里操作
      }
    }
    await router.replace('/dashboard')
  } catch (e) {
    triggerShake()
    ElMessage.error(e.response?.data?.message || '登录失败')
  } finally {
    loading.value = false
  }
}

function triggerShake() {
  shaking.value = true
  setTimeout(() => shaking.value = false, 600)
}

// ── 生物识别登录（WebAuthn - Windows Hello 人脸/指纹） ────────────────────────
const bioUsername   = ref('')
const bioStep       = ref('input')   // input | verifying | success | error
const bioLoading    = ref(false)
const bioError      = ref('')
const bioStatusText = ref('请完成 Windows Hello 验证...')
const bioEmoji      = ref('🔐')

function switchFace() {
  mode.value = 'face'
  bioStep.value = 'input'
  bioError.value = ''
  if (form.username) bioUsername.value = form.username
}

async function startBioLogin() {
  if (!bioUsername.value.trim()) { ElMessage.warning('请输入用户名或邮箱'); return }
  if (!window.PublicKeyCredential) {
    ElMessage.error('当前浏览器不支持 WebAuthn，请使用 Chrome / Edge'); return
  }
  bioLoading.value = true
  bioStep.value = 'verifying'
  bioStatusText.value = '正在获取验证选项...'
  bioEmoji.value = '🔐'
  try {
    const optRes = await fetch('/api/webauthn/login-options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: bioUsername.value.trim() })
    })
    const optData = await optRes.json()
    if (!optData.success) throw new Error(optData.message)
    const { userId, options } = optData

    bioStatusText.value = '请完成 Windows Hello 验证...'
    bioEmoji.value = '👁️'

    const credential = await navigator.credentials.get({
      publicKey: {
        challenge: b64ToUint8(options.challenge),
        rpId: options.rpId,
        allowCredentials: options.allowCredentials.map(c => ({
          type: c.type, id: b64ToUint8(c.id), transports: c.transports
        })),
        userVerification: options.userVerification,
        timeout: options.timeout
      }
    })

    bioStatusText.value = '验证中...'
    bioEmoji.value = '⚙️'

    const verifyRes = await fetch('/api/webauthn/login-verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        response: {
          id: credential.id,
          rawId:             uint8ToB64(new Uint8Array(credential.rawId)),
          clientDataJSON:    uint8ToB64(new Uint8Array(credential.response.clientDataJSON)),
          authenticatorData: uint8ToB64(new Uint8Array(credential.response.authenticatorData)),
          signature:         uint8ToB64(new Uint8Array(credential.response.signature)),
          userHandle: credential.response.userHandle
            ? uint8ToB64(new Uint8Array(credential.response.userHandle)) : null
        }
      })
    })
    const verifyData = await verifyRes.json()
    if (!verifyData.success) throw new Error(verifyData.message)

    bioStep.value = 'success'
    userStore.setToken(verifyData.data.token)
    userStore.setUser(verifyData.data.user)
    ElMessage.success('生物识别登录成功')
    setTimeout(() => router.replace('/dashboard'), 800)
  } catch (e) {
    bioStep.value = 'error'
    bioError.value = e.name === 'NotAllowedError' ? '验证被取消或超时，请重试' : (e.message || '验证失败')
  } finally {
    bioLoading.value = false
  }
}

// ── 绑定生物识别（密码登录成功后调用） ───────────────────────────────────────
async function bindBiometric(token) {
  if (!window.PublicKeyCredential) { ElMessage.error('当前浏览器不支持 WebAuthn'); return }
  try {
    const optRes = await fetch('/api/webauthn/register-options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
    })
    const optData = await optRes.json()
    if (!optData.success) throw new Error(optData.message)
    const { options } = optData

    const credential = await navigator.credentials.create({
      publicKey: {
        challenge: b64ToUint8(options.challenge),
        rp: options.rp,
        user: { id: b64ToUint8(options.user.id), name: options.user.name, displayName: options.user.displayName },
        pubKeyCredParams: options.pubKeyCredParams,
        authenticatorSelection: options.authenticatorSelection,
        timeout: options.timeout,
        attestation: options.attestation
      }
    })

    const verifyRes = await fetch('/api/webauthn/register-verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        id: credential.id,
        rawId: uint8ToB64(new Uint8Array(credential.rawId)),
        response: {
          clientDataJSON:    uint8ToB64(new Uint8Array(credential.response.clientDataJSON)),
          authenticatorData: uint8ToB64(new Uint8Array(credential.response.getAuthenticatorData?.() ?? credential.response.authenticatorData)),
          attestationObject: uint8ToB64(new Uint8Array(credential.response.attestationObject))
        }
      })
    })
    const verifyData = await verifyRes.json()
    if (!verifyData.success) throw new Error(verifyData.message)
    ElMessage.success('生物识别绑定成功！下次可直接使用 Windows Hello 登录')
  } catch (e) {
    if (e.name === 'NotAllowedError') ElMessage.warning('绑定被取消')
    else ElMessage.error(e.message || '绑定失败')
  }
}

// ── WebAuthn 工具函数 ─────────────────────────────────────────────────────────
function b64ToUint8(b64) {
  const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(bin, c => c.charCodeAt(0))
}
function uint8ToB64(u8) {
  return btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

// ── 扫码登录 ──────────────────────────────────────────
const qrCanvasRef = ref(null)
const qrExpired = ref(false)
const qrSeconds = ref(120)
let qrTimer = null
let qrPollTimer = null

async function switchQR() {
  mode.value = 'qr'
  await nextTick()
  refreshQR()
}

async function refreshQR() {
  qrExpired.value = false
  qrSeconds.value = 120
  clearInterval(qrTimer)
  clearInterval(qrPollTimer)

  const token = 'qr_' + Date.now() + '_' + Math.random().toString(36).slice(2)
  const url = `http://localhost:3000/api/auth/qr-login?token=${token}`

  if (qrCanvasRef.value) {
    await QRCode.toCanvas(qrCanvasRef.value, url, {
      width: 180, margin: 1,
      color: { dark: '#1a1a2e', light: '#ffffff' }
    })
  }

  qrTimer = setInterval(() => {
    qrSeconds.value--
    if (qrSeconds.value <= 0) {
      clearInterval(qrTimer)
      clearInterval(qrPollTimer)
      qrExpired.value = true
    }
  }, 1000)

  // 轮询后端扫码状态（后端未启用该能力时自动静默降级）
  qrPollTimer = setInterval(async () => {
    try {
      const resp = await fetch(`/api/auth/qr-status?token=${encodeURIComponent(token)}`, {
        method: 'GET'
      })
      if (!resp.ok) {
        // 后端未实现二维码登录时直接保持演示模式
        return
      }
      const data = await resp.json()
      if (data?.success && data?.scanned && data?.token) {
        clearInterval(qrTimer)
        clearInterval(qrPollTimer)
        userStore.setToken(data.token)
        await userStore.fetchUserInfo()
        ElMessage.success('扫码登录成功')
        router.push('/dashboard')
      }
    } catch {
      // 网络波动下保持静默，避免干扰登录页
    }
  }, 2000)
}

// ── 切换模式清理 ──────────────────────────────────────
function switchMode(m) {
  if (mode.value === 'qr') { clearInterval(qrTimer); clearInterval(qrPollTimer) }
  mode.value = m
}

// ── 生命周期 ──────────────────────────────────────────
onMounted(() => {
  initStars()
  drawStars()
  window.addEventListener('resize', initStars)
})

onUnmounted(() => {
  cancelAnimationFrame(animFrame)
  window.removeEventListener('resize', initStars)
  clearInterval(qrTimer)
  clearInterval(qrPollTimer)
})
</script>

<style scoped>
/* ── 背景 ── */
.login-bg {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-image: url('/assets/login-background.jpg');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  /* 图片加载失败时的后备色 */
  background-color: #1a1a4e;
  overflow: hidden;
}

/* 在背景图上叠一层半透明深色，让星星和蝴蝶更突出 */
.login-bg::before {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(10, 8, 40, 0.45);
  z-index: 0;
}

.star-canvas {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}

/* ── 蝴蝶 ── */
.butterfly-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 1;
}

.butterfly {
  position: absolute;
  width: 52px;
  animation: flyAround linear infinite;
}

.butterfly svg .wing {
  transform-origin: center;
  animation: flapWing 0.35s ease-in-out infinite alternate;
}

.butterfly svg .wing.left  { transform-origin: 29px 20px; }
.butterfly svg .wing.right { transform-origin: 31px 20px; }

@keyframes flapWing {
  from { transform: scaleX(1); }
  to   { transform: scaleX(0.15); }
}

@keyframes flyAround {
  0%   { transform: translate(0, 0) rotate(0deg) scale(var(--s, 1)); }
  20%  { transform: translate(60px, -80px) rotate(15deg) scale(var(--s, 1)); }
  40%  { transform: translate(-40px, -140px) rotate(-10deg) scale(var(--s, 1)); }
  60%  { transform: translate(80px, -60px) rotate(20deg) scale(var(--s, 1)); }
  80%  { transform: translate(-20px, -100px) rotate(-5deg) scale(var(--s, 1)); }
  100% { transform: translate(0, 0) rotate(0deg) scale(var(--s, 1)); }
}

/* ── 登录卡片 ── */
.login-card {
  position: relative;
  z-index: 10;
  width: 400px;
  background: rgba(255, 255, 255, 0.07);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 24px;
  padding: 36px 40px 32px;
  box-shadow: 0 8px 60px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255,255,255,0.05);
  transition: transform 0.2s;
}

.login-card.shake {
  animation: shake 0.5s ease;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20%       { transform: translateX(-8px); }
  40%       { transform: translateX(8px); }
  60%       { transform: translateX(-5px); }
  80%       { transform: translateX(5px); }
}

/* ── 标题 ── */
.card-title {
  text-align: center;
  margin-bottom: 24px;
}

.title-icon { font-size: 32px; }

.card-title h2 {
  margin: 8px 0 4px;
  font-size: 22px;
  font-weight: 700;
  color: #fff;
  letter-spacing: 1px;
}

.card-title p {
  font-size: 12px;
  color: rgba(255,255,255,0.45);
  margin: 0;
}

/* ── Tabs ── */
.login-tabs {
  display: flex;
  gap: 4px;
  background: rgba(255,255,255,0.06);
  border-radius: var(--radius-md);
  padding: 4px;
  margin-bottom: 24px;
}

.tab {
  flex: 1;
  padding: 8px 0;
  border: none;
  background: transparent;
  color: rgba(255,255,255,0.5);
  border-radius: 9px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.25s;
}

.tab.active {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  font-weight: 600;
  box-shadow: 0 2px 12px rgba(102,126,234,0.4);
}

/* ── 输入框 ── */
.input-wrap {
  position: relative;
  display: flex;
  align-items: center;
  background: rgba(255,255,255,0.08);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: var(--radius-md);
  margin-bottom: 14px;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.input-wrap:focus-within {
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102,126,234,0.2);
}

.input-icon {
  padding: 0 12px;
  font-size: 16px;
  flex-shrink: 0;
}

.input-wrap input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: #fff;
  font-size: 14px;
  padding: 13px 0;
}

.input-wrap input::placeholder { color: rgba(255,255,255,0.3); }

.eye-btn {
  padding: 0 14px;
  cursor: pointer;
  font-size: 16px;
  user-select: none;
}

/* ── 登录按钮 ── */
.login-btn {
  width: 100%;
  padding: 13px;
  border: none;
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 2px;
  cursor: pointer;
  margin-top: 6px;
  transition: opacity 0.2s, transform 0.15s, box-shadow 0.2s;
  box-shadow: 0 4px 20px rgba(102,126,234,0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 46px;
}

.login-btn:hover:not(:disabled) {
  opacity: 0.9;
  transform: translateY(-1px);
  box-shadow: 0 6px 28px rgba(102,126,234,0.55);
}

.login-btn:disabled { opacity: 0.6; cursor: not-allowed; }

.login-btn.secondary {
  background: linear-gradient(135deg, #11998e, #38ef7d);
  box-shadow: 0 4px 20px rgba(56,239,125,0.3);
}

.spinner {
  width: 18px; height: 18px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

/* ── 底部链接 ── */
.form-links {
  display: flex;
  justify-content: space-between;
  margin-top: 14px;
}

.form-links a {
  font-size: 12px;
  color: rgba(255,255,255,0.45);
  text-decoration: none;
  transition: color 0.2s;
}

.form-links a:hover { color: #667eea; }

/* ── 生物识别 UI ── */
.bio-input { text-align: center; }

.bio-icon { font-size: 48px; margin-bottom: 8px; }

.bio-desc {
  font-size: 13px;
  color: rgba(255,255,255,0.6);
  margin: 0 0 16px;
}

.bio-verifying {
  text-align: center;
  padding: 16px 0;
}

.bio-anim {
  position: relative;
  width: 100px;
  height: 100px;
  margin: 0 auto 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bio-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid rgba(102,126,234,0.5);
  animation: bioRing 1.5s ease-in-out infinite;
}

.bio-ring.ring2 {
  animation-delay: 0.5s;
  border-color: rgba(118,75,162,0.4);
}

.bio-anim.success .bio-ring { border-color: rgba(56,239,125,0.5); }
.bio-anim.error   .bio-ring { border-color: rgba(255,107,107,0.5); }

@keyframes bioRing {
  0%   { transform: scale(0.8); opacity: 1; }
  100% { transform: scale(1.4); opacity: 0; }
}

.bio-emoji {
  font-size: 36px;
  position: relative;
  z-index: 1;
}

.bio-status-text {
  font-size: 14px;
  color: rgba(255,255,255,0.7);
  margin: 0;
}

/* ── 人脸识别（旧样式保留兼容） ── */
.face-area { text-align: center; }

.face-frame {
  position: relative;
  width: 200px;
  height: 200px;
  margin: 0 auto 16px;
  border-radius: 50%;
  overflow: hidden;
  border: 3px solid rgba(102,126,234,0.5);
  box-shadow: 0 0 30px rgba(102,126,234,0.3);
  background: #000;
}

.face-frame.scanning { border-color: #38ef7d; box-shadow: 0 0 30px rgba(56,239,125,0.4); }
.face-frame.success  { border-color: #38ef7d; box-shadow: 0 0 40px rgba(56,239,125,0.6); }
.face-frame.error    { border-color: #ff6b6b; box-shadow: 0 0 30px rgba(255,107,107,0.4); }

.face-frame video {
  width: 100%; height: 100%;
  object-fit: cover;
}

.face-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.scan-ring {
  width: 140px; height: 140px;
  border: 2px solid rgba(102,126,234,0.6);
  border-radius: 50%;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); opacity: 0.6; }
  50%       { transform: scale(1.08); opacity: 1; }
}

.scan-line {
  position: absolute;
  width: 140px; height: 2px;
  background: linear-gradient(90deg, transparent, #38ef7d, transparent);
  animation: scanMove 1.5s ease-in-out infinite;
}

@keyframes scanMove {
  0%   { transform: translateY(-60px); opacity: 0; }
  20%  { opacity: 1; }
  80%  { opacity: 1; }
  100% { transform: translateY(60px); opacity: 0; }
}

.face-hint {
  position: absolute;
  bottom: 8px;
  left: 0; right: 0;
  font-size: 11px;
  color: rgba(255,255,255,0.7);
  text-align: center;
}

.success-text { color: #38ef7d; }
.error-text   { color: #ff6b6b; }

.face-tip {
  font-size: 11px;
  color: rgba(255,255,255,0.3);
  margin-top: 12px;
  line-height: 1.5;
}

/* ── 扫码登录 ── */
.qr-area { text-align: center; }

.qr-wrap {
  position: relative;
  width: 196px;
  min-height: 196px;
  margin: 0 auto 12px;
  padding: 8px;
  border-radius: var(--radius-md);
  overflow: visible;
  background: #fff;
  box-shadow: 0 4px 24px rgba(0,0,0,0.3);
}

.qr-canvas {
  display: block;
  width: 180px;
  height: 180px;
  min-height: 180px;
}

.qr-scan-line {
  position: absolute;
  left: 0; right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, #667eea, transparent);
  animation: qrScan 2s ease-in-out infinite;
}

@keyframes qrScan {
  0%   { top: 0; }
  100% { top: 100%; }
}

.qr-expired {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.75);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
  border-radius: var(--radius-md);
  line-height: 1.8;
}

.qr-expired span { font-size: 28px; }

.qr-hint {
  font-size: 13px;
  color: rgba(255,255,255,0.6);
  margin: 0 0 8px;
}

.qr-countdown {
  font-size: 12px;
  color: rgba(255,255,255,0.4);
}

.countdown { font-weight: 700; color: #667eea; }
.countdown.warn { color: #ff6b6b; }
</style>

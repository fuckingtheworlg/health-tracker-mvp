const express = require('express')
const cors = require('cors')
const tcb = require('@cloudbase/node-sdk')
const jwt = require('jsonwebtoken')

const app = express()
app.use(cors())
app.use(express.json())

// CloudBase 初始化（使用环境变量或直接配置）
const cloudApp = tcb.init({
  env: process.env.TCB_ENV || 'cloudbase-5gycpc3ka9f922d4',
  secretId: process.env.SECRET_ID || '',
  secretKey: process.env.SECRET_KEY || ''
})

const db = cloudApp.database()
const _ = db.command

const JWT_SECRET = process.env.JWT_SECRET || 'health-tracker-admin-2026'
const ADMIN_USER = process.env.ADMIN_USER || 'admin'
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin123'

// ===== JWT 认证中间件 =====
function authMiddleware(req, res, next) {
  const token = req.headers.authorization && req.headers.authorization.replace('Bearer ', '')
  if (!token) {
    return res.status(401).json({ success: false, message: '未登录' })
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.adminUser = decoded
    next()
  } catch (e) {
    return res.status(401).json({ success: false, message: 'token无效或已过期' })
  }
}

// ===== 管理员登录 =====
app.post('/api/login', (req, res) => {
  const { username, password } = req.body
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    const token = jwt.sign({ username, role: 'admin' }, JWT_SECRET, { expiresIn: '7d' })
    res.json({ success: true, data: { token, userInfo: { username, role: 'admin' } } })
  } else {
    res.json({ success: false, message: '用户名或密码错误' })
  }
})

// ===== 数据概览 =====
app.get('/api/dashboard', authMiddleware, async (req, res) => {
  try {
    const [userCount, reportCount, orderCount] = await Promise.all([
      db.collection('users').count(),
      db.collection('reports').count(),
      db.collection('orders').count()
    ])

    res.json({
      success: true,
      data: {
        userCount: userCount.total,
        reportCount: reportCount.total,
        orderCount: orderCount.total
      }
    })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

// ===== 用户管理 =====
app.get('/api/users', authMiddleware, async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query
    const skip = (page - 1) * pageSize
    const total = await db.collection('users').count()
    const list = await db.collection('users')
      .orderBy('created_at', 'desc')
      .skip(skip)
      .limit(Number(pageSize))
      .get()

    res.json({ success: true, data: list.data, total: total.total })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

// ===== 报告管理 =====
app.get('/api/reports', authMiddleware, async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query
    const skip = (page - 1) * pageSize
    const total = await db.collection('reports').count()
    const list = await db.collection('reports')
      .orderBy('created_at', 'desc')
      .skip(skip)
      .limit(Number(pageSize))
      .get()

    res.json({ success: true, data: list.data, total: total.total })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

app.delete('/api/reports/:id', authMiddleware, async (req, res) => {
  try {
    await db.collection('indicators').where({ report_id: req.params.id }).remove()
    await db.collection('reports').doc(req.params.id).remove()
    res.json({ success: true })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

// ===== 指标字典管理 =====
app.get('/api/indicators', authMiddleware, async (req, res) => {
  try {
    const list = await db.collection('indicator_dict')
      .orderBy('sort_order', 'asc')
      .limit(200)
      .get()
    res.json({ success: true, data: list.data })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

app.post('/api/indicators', authMiddleware, async (req, res) => {
  try {
    const data = { ...req.body, created_at: new Date(), updated_at: new Date(), is_active: 1 }
    const existing = await db.collection('indicator_dict')
      .where({ indicator_code: data.indicator_code })
      .get()
    if (existing.data.length > 0) {
      return res.json({ success: false, message: '指标编码已存在' })
    }
    const result = await db.collection('indicator_dict').add(data)
    res.json({ success: true, data: { id: result.id } })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

app.put('/api/indicators/:id', authMiddleware, async (req, res) => {
  try {
    const data = { ...req.body, updated_at: new Date() }
    delete data._id
    await db.collection('indicator_dict').doc(req.params.id).update(data)
    res.json({ success: true })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

app.delete('/api/indicators/:id', authMiddleware, async (req, res) => {
  try {
    await db.collection('indicator_dict').doc(req.params.id).remove()
    res.json({ success: true })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

// ===== 会员套餐管理 =====
app.get('/api/membership-plans', authMiddleware, async (req, res) => {
  try {
    const list = await db.collection('membership_plans').orderBy('sort_order', 'asc').get()
    res.json({ success: true, data: list.data })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

app.put('/api/membership-plans/:id', authMiddleware, async (req, res) => {
  try {
    const data = { ...req.body, updated_at: new Date() }
    delete data._id
    await db.collection('membership_plans').doc(req.params.id).update(data)
    res.json({ success: true })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

// ===== 订单管理 =====
app.get('/api/orders', authMiddleware, async (req, res) => {
  try {
    const { page = 1, pageSize = 20 } = req.query
    const skip = (page - 1) * pageSize
    const total = await db.collection('orders').count()
    const list = await db.collection('orders')
      .orderBy('created_at', 'desc')
      .skip(skip)
      .limit(Number(pageSize))
      .get()
    res.json({ success: true, data: list.data, total: total.total })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

// ===== 公告管理 =====
app.get('/api/announcements', authMiddleware, async (req, res) => {
  try {
    const list = await db.collection('announcements').orderBy('created_at', 'desc').limit(50).get()
    res.json({ success: true, data: list.data })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

app.post('/api/announcements', authMiddleware, async (req, res) => {
  try {
    const data = { ...req.body, created_at: new Date(), updated_at: new Date(), view_count: 0 }
    const result = await db.collection('announcements').add(data)
    res.json({ success: true, data: { id: result.id } })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

app.put('/api/announcements/:id', authMiddleware, async (req, res) => {
  try {
    const data = { ...req.body, updated_at: new Date() }
    delete data._id
    await db.collection('announcements').doc(req.params.id).update(data)
    res.json({ success: true })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

app.delete('/api/announcements/:id', authMiddleware, async (req, res) => {
  try {
    await db.collection('announcements').doc(req.params.id).remove()
    res.json({ success: true })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

// ===== 轮播图管理 =====
app.get('/api/banners', authMiddleware, async (req, res) => {
  try {
    const list = await db.collection('banners').orderBy('sort_order', 'asc').get()
    res.json({ success: true, data: list.data })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

app.post('/api/banners', authMiddleware, async (req, res) => {
  try {
    const data = { ...req.body, created_at: new Date(), updated_at: new Date() }
    const result = await db.collection('banners').add(data)
    res.json({ success: true, data: { id: result.id } })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

app.delete('/api/banners/:id', authMiddleware, async (req, res) => {
  try {
    await db.collection('banners').doc(req.params.id).remove()
    res.json({ success: true })
  } catch (e) {
    res.json({ success: false, message: e.message })
  }
})

// ===== 启动服务 =====
const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`管理后台API服务已启动: http://localhost:${PORT}`)
  console.log(`环境ID: ${process.env.TCB_ENV || 'cloudbase-5gycpc3ka9f922d4'}`)
})

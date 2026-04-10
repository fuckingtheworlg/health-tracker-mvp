// 云函数：获取用户统计
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { type } = event

  try {
    const userRes = await db.collection('users').where({ openid: OPENID }).get()
    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在' }
    }
    const userId = userRes.data[0]._id
    const createdAt = userRes.data[0].created_at

    // 返回用户拥有数据的指标编码列表
    if (type === 'indicator_codes') {
      const indicatorRes = await db.collection('indicators')
        .where({ user_id: userId })
        .field({ indicator_code: true })
        .limit(1000)
        .get()

      const codes = [...new Set(indicatorRes.data.map(item => item.indicator_code).filter(Boolean))]
      return {
        success: true,
        data: { codes }
      }
    }

    // 默认：返回基础统计
    const reportCountRes = await db.collection('reports').where({ user_id: userId }).count()
    const indicatorCountRes = await db.collection('indicators').where({ user_id: userId }).count()
    const daysCount = Math.ceil((Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24))

    return {
      success: true,
      data: {
        reportCount: reportCountRes.total,
        indicatorCount: indicatorCountRes.total,
        daysCount: daysCount
      }
    }

  } catch (err) {
    console.error('获取统计失败:', err)
    return { success: false, message: err.message }
  }
}

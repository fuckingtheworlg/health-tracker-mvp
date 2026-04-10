// 云函数：获取轮播图
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { type = 'home' } = event

  try {
    const now = new Date()

    const bannersRes = await db.collection('banners')
      .where({
        type: type,
        is_active: 1,
        $or: [
          { start_time: _.lte(now), end_time: _.gte(now) },
          { start_time: null, end_time: null },
          { start_time: _.lte(now), end_time: null },
          { start_time: null, end_time: _.gte(now) }
        ]
      })
      .orderBy('sort_order', 'asc')
      .get()

    return {
      success: true,
      data: bannersRes.data
    }

  } catch (err) {
    console.error('获取轮播图失败:', err)
    return { success: false, message: err.message }
  }
}

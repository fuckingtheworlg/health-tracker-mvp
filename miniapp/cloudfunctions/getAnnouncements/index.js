// 云函数：获取公告列表
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { page = 1, pageSize = 10, limit = 0 } = event

  try {
    const now = new Date()

    // 构建查询条件 - 只显示在有效期内的公告
    let where = {
      $or: [
        { start_time: _.lte(now), end_time: _.gte(now) },
        { start_time: null, end_time: null },
        { start_time: _.lte(now), end_time: null },
        { start_time: null, end_time: _.gte(now) }
      ]
    }

    let query = db.collection('announcements').where(where)

    // 排序：置顶优先，然后按时间倒序
    query = query.orderBy('is_top', 'desc').orderBy('created_at', 'desc')

    // 分页或限制数量
    if (limit > 0) {
      query = query.limit(limit)
    } else {
      query = query.skip((page - 1) * pageSize).limit(pageSize)
    }

    const announcementsRes = await query.get()

    return {
      success: true,
      data: announcementsRes.data
    }

  } catch (err) {
    console.error('获取公告失败:', err)
    return { success: false, message: err.message }
  }
}

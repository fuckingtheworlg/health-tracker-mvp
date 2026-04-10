// 云函数：获取报告列表
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { page = 1, pageSize = 10, filter = 'all', keyword = '' } = event
  const { OPENID } = cloud.getWXContext()

  try {
    // 获取用户信息
    const userRes = await db.collection('users').where({ openid: OPENID }).get()
    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在' }
    }
    const userId = userRes.data[0]._id

    // 构建查询条件
    let where = { user_id: userId }
    
    if (filter === 'completed') {
      where.ocr_status = 'completed'
    } else if (filter === 'abnormal') {
      where.abnormal_items = _.gt(0)
    }

    if (keyword) {
      where.report_name = db.RegExp({
        regexp: keyword,
        options: 'i'
      })
    }

    // 查询总数
    const countRes = await db.collection('reports').where(where).count()
    const total = countRes.total

    // 查询数据
    const reportsRes = await db.collection('reports')
      .where(where)
      .orderBy('created_at', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get()

    return {
      success: true,
      data: reportsRes.data,
      pagination: {
        page,
        pageSize,
        total,
        hasMore: page * pageSize < total
      }
    }

  } catch (err) {
    console.error('获取报告列表失败:', err)
    return { success: false, message: err.message }
  }
}

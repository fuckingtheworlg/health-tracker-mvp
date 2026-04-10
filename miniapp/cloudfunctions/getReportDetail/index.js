// 云函数：获取报告详情
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { reportId } = event
  const { OPENID } = cloud.getWXContext()

  try {
    // 获取用户信息
    const userRes = await db.collection('users').where({ openid: OPENID }).get()
    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在' }
    }
    const userId = userRes.data[0]._id

    // 获取报告详情
    const reportRes = await db.collection('reports').doc(reportId).get()
    if (!reportRes.data) {
      return { success: false, message: '报告不存在' }
    }

    const report = reportRes.data

    // 检查权限
    if (report.user_id !== userId) {
      return { success: false, message: '无权访问' }
    }

    // 获取指标数据
    const indicatorsRes = await db.collection('indicators')
      .where({ report_id: reportId })
      .orderBy('created_at', 'asc')
      .get()

    return {
      success: true,
      data: {
        report,
        indicators: indicatorsRes.data
      }
    }

  } catch (err) {
    console.error('获取报告详情失败:', err)
    return { success: false, message: err.message }
  }
}

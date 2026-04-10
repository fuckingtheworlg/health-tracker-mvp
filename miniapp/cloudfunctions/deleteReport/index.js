// 云函数：删除报告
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

    // 检查报告权限
    const reportRes = await db.collection('reports').doc(reportId).get()
    if (!reportRes.data) {
      return { success: false, message: '报告不存在' }
    }
    if (reportRes.data.user_id !== userId) {
      return { success: false, message: '无权删除' }
    }

    const now = new Date()

    // 删除关联的指标
    await db.collection('indicators').where({ report_id: reportId }).remove()

    // 删除报告图片（可选）
    const imageUrls = reportRes.data.image_urls || []
    if (imageUrls.length > 0) {
      try {
        await cloud.deleteFile({ fileList: imageUrls })
      } catch (err) {
        console.log('删除图片失败:', err)
      }
    }

    // 删除报告
    await db.collection('reports').doc(reportId).remove()

    try {
      await db.collection('operation_logs').add({
        data: {
          user_type: 'user', user_id: userId, action: 'delete_report',
          target_type: 'report', target_id: reportId,
          detail: { report_name: reportRes.data.report_name }, created_at: now
        }
      })
    } catch (logErr) { console.warn('记录日志失败:', logErr.message) }

    return { success: true, message: '删除成功' }

  } catch (err) {
    console.error('删除报告失败:', err)
    return { success: false, message: err.message }
  }
}

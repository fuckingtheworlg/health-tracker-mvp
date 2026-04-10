// 云函数：添加指标
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { reportId, indicatorCode, indicatorName, indicatorValue, unit, referenceRange, status } = event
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
      return { success: false, message: '无权操作' }
    }

    const now = new Date()

    // 添加指标
    const indicatorData = {
      report_id: reportId,
      user_id: userId,
      indicator_code: indicatorCode,
      indicator_name: indicatorName,
      indicator_value: indicatorValue,
      unit: unit,
      reference_range: referenceRange,
      status: status,
      is_manual: 1,
      original_value: indicatorValue,
      created_at: now,
      updated_at: now
    }

    const indicatorRes = await db.collection('indicators').add({ data: indicatorData })

    // 更新报告统计
    const indicatorsRes = await db.collection('indicators').where({ report_id: reportId }).get()
    const totalItems = indicatorsRes.data.length
    const abnormalItems = indicatorsRes.data.filter(i => i.status !== 'normal').length

    await db.collection('reports').doc(reportId).update({
      data: {
        total_items: totalItems,
        abnormal_items: abnormalItems,
        updated_at: now
      }
    })

    return {
      success: true,
      data: { indicatorId: indicatorRes._id }
    }

  } catch (err) {
    console.error('添加指标失败:', err)
    return { success: false, message: err.message }
  }
}

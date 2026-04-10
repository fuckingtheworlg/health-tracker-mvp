// 云函数：更新报告
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { reportId, indicators, remark } = event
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
      return { success: false, message: '无权修改' }
    }

    const now = new Date()

    // 更新指标
    if (indicators && indicators.length > 0) {
      for (const indicator of indicators) {
        if (indicator._id) {
          // 更新现有指标
          await db.collection('indicators').doc(indicator._id).update({
            data: {
              indicator_value: indicator.indicator_value,
              status: indicator.status,
              is_manual: indicator.is_manual || 0,
              updated_at: now
            }
          })
        }
      }

      // 重新计算异常指标数
      const abnormalCount = indicators.filter(i => i.status !== 'normal').length
      await db.collection('reports').doc(reportId).update({
        data: {
          abnormal_items: abnormalCount,
          updated_at: now
        }
      })
    }

    // 更新备注
    if (remark !== undefined) {
      await db.collection('reports').doc(reportId).update({
        data: {
          remark: remark,
          updated_at: now
        }
      })
    }

    try {
      await db.collection('operation_logs').add({
        data: {
          user_type: 'user', user_id: userId, action: 'update_report',
          target_type: 'report', target_id: reportId,
          detail: { indicators_count: indicators ? indicators.length : 0 },
          created_at: now
        }
      })
    } catch (logErr) { console.warn('记录日志失败:', logErr.message) }

    return { success: true, message: '更新成功' }

  } catch (err) {
    console.error('更新报告失败:', err)
    return { success: false, message: err.message }
  }
}

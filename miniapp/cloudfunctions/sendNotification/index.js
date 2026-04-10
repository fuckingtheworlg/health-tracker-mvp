// 云函数：发送通知
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { userId, type, title, content, data } = event

  try {
    const now = new Date()

    // 创建通知记录
    const notificationRes = await db.collection('notifications').add({
      data: {
        user_id: userId,
        type: type || 'system',
        title: title || '系统通知',
        content: content || '',
        data: data || {},
        is_read: false,
        created_at: now
      }
    })

    try {
      await db.collection('operation_logs').add({
        data: {
          user_type: 'system', user_id: userId, action: 'send_notification',
          target_type: 'user', target_id: userId,
          detail: { type, title, notification_id: notificationRes._id }, created_at: now
        }
      })
    } catch (logErr) { console.warn('记录日志失败:', logErr.message) }

    return {
      success: true,
      message: '通知发送成功',
      data: { notificationId: notificationRes._id }
    }

  } catch (err) {
    console.error('发送通知失败:', err)
    return { success: false, message: err.message }
  }
}
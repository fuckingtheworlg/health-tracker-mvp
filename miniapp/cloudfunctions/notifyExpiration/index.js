// 云函数：会员到期提醒
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const now = new Date()
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

    // 查询即将到期的会员订单（7天内到期）
    const expiringOrdersRes = await db.collection('orders')
      .where({
        status: 'paid',
        expire_time: db.command.and(
          db.command.gt(now),
          db.command.lte(sevenDaysLater)
        )
      })
      .get()

    if (expiringOrdersRes.data.length === 0) {
      return { success: true, message: '暂无即将到期的会员', data: { count: 0 } }
    }

    let notificationCount = 0

    // 为每个即将到期的会员发送通知
    for (const order of expiringOrdersRes.data) {
      try {
        // 获取用户信息
        const userRes = await db.collection('users').doc(order.user_id).get()
        if (!userRes.data) continue

        const user = userRes.data
        const daysLeft = Math.ceil((new Date(order.expire_time) - now) / (1000 * 60 * 60 * 24))

        // 检查是否已发送过通知
        const existingNotification = await db.collection('notifications')
          .where({
            user_id: order.user_id,
            type: 'member_expiry',
            created_at: db.command.gt(new Date(now.getFullYear(), now.getMonth(), now.getDate()))
          })
          .get()

        if (existingNotification.data.length > 0) {
          continue // 今天已发送过通知
        }

        // 创建通知记录
        await db.collection('notifications').add({
          data: {
            user_id: order.user_id,
            type: 'member_expiry',
            title: '会员即将到期',
            content: `您的会员还剩 ${daysLeft} 天到期，请及时续费以继续享受完整功能。`,
            is_read: false,
            created_at: now,
            expire_time: order.expire_time
          }
        })

        notificationCount++

        try {
          await db.collection('operation_logs').add({
            data: {
              user_type: 'system', user_id: order.user_id, action: 'send_expiry_notification',
              target_type: 'user', target_id: order.user_id,
              detail: { days_left: daysLeft, order_id: order._id }, created_at: now
            }
          })
        } catch (logErr) { /* 日志集合可能不存在，忽略 */ }

      } catch (err) {
        console.error(`为用户 ${order.user_id} 发送到期提醒失败:`, err)
      }
    }

    return {
      success: true,
      message: `已为 ${notificationCount} 位用户发送到期提醒`,
      data: { count: notificationCount }
    }

  } catch (err) {
    console.error('发送到期提醒失败:', err)
    return { success: false, message: err.message }
  }
}
// 云函数：取消订单
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { orderId } = event
  const { OPENID } = cloud.getWXContext()

  try {
    // 获取用户信息
    const userRes = await db.collection('users').where({ openid: OPENID }).get()
    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在' }
    }
    const userId = userRes.data[0]._id

    // 获取订单信息
    const orderRes = await db.collection('orders').doc(orderId).get()
    if (!orderRes.data) {
      return { success: false, message: '订单不存在' }
    }

    const order = orderRes.data

    // 检查订单权限
    if (order.user_id !== userId) {
      return { success: false, message: '无权操作' }
    }

    // 检查订单状态
    if (order.status !== 'pending') {
      return { success: false, message: '订单状态异常，无法取消' }
    }

    const now = new Date()

    // 更新订单状态
    await db.collection('orders').doc(orderId).update({
      data: {
        status: 'cancelled',
        cancelled_at: now,
        updated_at: now
      }
    })

    try {
      await db.collection('operation_logs').add({
        data: {
          user_type: 'user', user_id: userId, action: 'cancel_order',
          target_type: 'order', target_id: orderId,
          detail: { product_name: order.product_name, amount: order.amount }, created_at: now
        }
      })
    } catch (logErr) { console.warn('记录日志失败:', logErr.message) }

    return { success: true, message: '取消成功' }

  } catch (err) {
    console.error('取消订单失败:', err)
    return { success: false, message: err.message }
  }
}
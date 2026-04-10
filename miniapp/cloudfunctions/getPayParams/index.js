// 云函数：获取支付参数
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { orderId } = event
  const { OPENID } = cloud.getWXContext()

  try {
    // 获取订单信息
    const orderRes = await db.collection('orders').doc(orderId).get()
    if (!orderRes.data) {
      return { success: false, message: '订单不存在' }
    }

    const order = orderRes.data

    // 检查订单状态
    if (order.status !== 'pending') {
      return { success: false, message: '订单状态异常' }
    }

    // 检查订单是否过期
    const now = new Date()
    if (now > new Date(order.expire_time)) {
      // 更新订单状态为过期
      await db.collection('orders').doc(orderId).update({
        data: { status: 'expired', updated_at: now }
      })
      return { success: false, message: '订单已过期' }
    }

    // 模拟支付参数（实际项目中需要调用微信支付API）
    const payment = {
      timeStamp: String(Math.floor(Date.now() / 1000)),
      nonceStr: Math.random().toString(36).substring(2, 15),
      package: `prepay_id=MOCK_${Date.now()}`,
      signType: 'MD5',
      paySign: Math.random().toString(36).substring(2, 15)
    }

    return {
      success: true,
      data: {
        payment,
        orderInfo: {
          orderId: order._id,
          amount: order.amount,
          productName: order.product_name
        }
      }
    }

  } catch (err) {
    console.error('获取支付参数失败:', err)
    return { success: false, message: err.message }
  }
}
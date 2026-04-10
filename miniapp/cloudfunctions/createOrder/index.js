// 云函数：创建订单
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { planId } = event
  const { OPENID } = cloud.getWXContext()

  try {
    // 1. 获取用户信息
    const userRes = await db.collection('users').where({ openid: OPENID }).get()
    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在' }
    }
    const userId = userRes.data[0]._id

    // 2. 获取套餐信息
    const planRes = await db.collection('membership_plans').doc(String(planId)).get()
    if (!planRes.data) {
      return { success: false, message: '套餐不存在' }
    }
    const plan = planRes.data

    // 3. 生成订单号
    const orderNo = generateOrderNo()

    // 4. 创建订单
    const orderData = {
      order_no: orderNo,
      user_id: userId,
      plan_id: planId,
      order_type: 'membership',
      amount: plan.price,
      pay_amount: plan.price,
      status: 'pending',
      pay_time: null,
      pay_method: '',
      transaction_id: '',
      expire_time: new Date(Date.now() + 30 * 60 * 1000), // 30分钟过期
      created_at: new Date(),
      updated_at: new Date()
    }

    const orderRes = await db.collection('orders').add({ data: orderData })

    // 5. 调用微信支付统一下单（需要配置商户号）
    // 这里返回模拟数据，实际项目中需要调用微信支付API
    const payment = {
      timeStamp: String(Math.floor(Date.now() / 1000)),
      nonceStr: generateNonceStr(),
      package: 'prepay_id=wx' + Date.now(),
      signType: 'RSA',
      paySign: 'mock_sign_' + Date.now()
    }

    return {
      success: true,
      data: {
        orderId: orderRes._id,
        orderNo,
        payment
      }
    }

  } catch (err) {
    console.error('创建订单失败:', err)
    return { success: false, message: err.message }
  }
}

// 生成订单号
function generateOrderNo() {
  const date = new Date()
  const prefix = 'HT' + date.getFullYear() + String(date.getMonth() + 1).padStart(2, '0') + String(date.getDate()).padStart(2, '0')
  const random = String(Math.floor(Math.random() * 1000000)).padStart(6, '0')
  return prefix + random
}

// 生成随机字符串
function generateNonceStr() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

// 云函数：检查订阅状态
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  try {
    // 获取用户信息
    const userRes = await db.collection('users').where({ openid: OPENID }).get()
    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在', data: { isValid: false, memberType: 'free' } }
    }

    const userId = userRes.data[0]._id
    const now = new Date()

    // 查询当前有效的会员订单
    const memberOrderRes = await db.collection('orders')
      .where({
        user_id: userId,
        status: 'paid',
        expire_time: db.command.gt(now)
      })
      .orderBy('created_at', 'desc')
      .limit(1)
      .get()

    if (memberOrderRes.data.length === 0) {
      return {
        success: true,
        data: {
          isValid: false,
          memberType: 'free',
          expireTime: null,
          daysLeft: 0,
          needsRenewal: true
        }
      }
    }

    const order = memberOrderRes.data[0]
    const expireTime = new Date(order.expire_time)
    const daysLeft = Math.ceil((expireTime - now) / (1000 * 60 * 60 * 24))

    // 获取套餐信息
    let memberType = 'monthly'
    let planName = '会员套餐'
    
    if (order.plan_id) {
      try {
        const planRes = await db.collection('membership_plans').doc(String(order.plan_id)).get()
        if (planRes.data) {
          memberType = planRes.data.plan_type
          planName = planRes.data.plan_name
        }
      } catch (e) {
        console.error('获取套餐信息失败:', e)
      }
    }

    return {
      success: true,
      data: {
        isValid: true,
        memberType,
        planName,
        expireTime: order.expire_time,
        daysLeft,
        needsRenewal: daysLeft <= 7,
        orderId: order._id
      }
    }

  } catch (err) {
    console.error('检查订阅状态失败:', err)
    return { 
      success: false, 
      message: err.message,
      data: { isValid: false, memberType: 'free' }
    }
  }
}
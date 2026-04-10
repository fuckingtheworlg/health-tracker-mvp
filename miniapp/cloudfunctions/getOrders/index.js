// 云函数：获取订单列表
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { page = 1, pageSize = 10, status = '' } = event
  const { OPENID } = cloud.getWXContext()

  try {
    // 获取用户信息
    const userRes = await db.collection('users').where({ openid: OPENID }).get()
    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在' }
    }
    const userId = userRes.data[0]._id

    // 构建查询条件
    let where = { user_id: userId }
    if (status) {
      where.status = status
    }

    // 查询订单
    const ordersRes = await db.collection('orders')
      .where(where)
      .orderBy('created_at', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get()

    // 获取套餐信息
    const ordersWithPlan = await Promise.all(
      ordersRes.data.map(async (order) => {
        if (order.plan_id) {
          try {
            const planRes = await db.collection('membership_plans').doc(String(order.plan_id)).get()
            return {
              ...order,
              plan_name: planRes.data?.plan_name || '未知套餐',
              plan_type: planRes.data?.plan_type || 'monthly',
              duration_days: planRes.data?.duration_days || 30
            }
          } catch (e) {
            return {
              ...order,
              plan_name: '未知套餐',
              plan_type: 'monthly',
              duration_days: 30
            }
          }
        }
        return order
      })
    )

    return {
      success: true,
      data: ordersWithPlan
    }

  } catch (err) {
    console.error('获取订单失败:', err)
    return { success: false, message: err.message }
  }
}

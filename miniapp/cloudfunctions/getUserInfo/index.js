// 云函数：获取用户信息
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  try {
    // 获取用户信息
    const userRes = await db.collection('users').where({ openid: OPENID }).get()
    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在' }
    }

    const user = userRes.data[0]
    const userId = user._id

    // 获取会员信息
    let memberInfo = {
      memberType: 'free',
      isExpired: true,
      expireTime: null
    }

    // 查询当前有效的会员订单
    const now = new Date()
    const memberOrderRes = await db.collection('orders')
      .where({
        user_id: userId,
        status: 'paid',
        expire_time: db.command.gt(now)
      })
      .orderBy('created_at', 'desc')
      .limit(1)
      .get()

    if (memberOrderRes.data.length > 0) {
      const order = memberOrderRes.data[0]
      
      // 获取套餐信息
      if (order.plan_id) {
        try {
          const planRes = await db.collection('membership_plans').doc(String(order.plan_id)).get()
          if (planRes.data) {
            memberInfo.memberType = planRes.data.plan_type
            memberInfo.expireTime = order.expire_time
            memberInfo.isExpired = now > new Date(order.expire_time)
            memberInfo.planName = planRes.data.plan_name
          }
        } catch (e) {
          console.error('获取套餐信息失败:', e)
        }
      }
    }

    // 获取用户统计
    const reportCountRes = await db.collection('reports').where({ user_id: userId }).count()
    const indicatorCountRes = await db.collection('indicators').where({ user_id: userId }).count()

    const userStats = {
      reportCount: reportCountRes.total,
      indicatorCount: indicatorCountRes.total,
      daysCount: Math.ceil((Date.now() - new Date(user.created_at).getTime()) / (1000 * 60 * 60 * 24))
    }

    return {
      success: true,
      data: {
        userInfo: {
          _id: user._id,
          openid: user.openid,
          nickname: user.nickname || '',
          avatarUrl: user.avatar_url || '',
          gender: user.gender || 0,
          birthday: user.birthday || '',
          phone: user.phone || '',
          notificationPreferences: user.notification_preferences || {},
          created_at: user.created_at,
          updated_at: user.updated_at
        },
        memberInfo,
        userStats
      }
    }

  } catch (err) {
    console.error('获取用户信息失败:', err)
    return { success: false, message: err.message }
  }
}
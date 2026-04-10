// 云函数：获取会员套餐
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const plansRes = await db.collection('membership_plans')
      .where({ is_active: 1 })
      .orderBy('sort_order', 'asc')
      .get()

    return {
      success: true,
      data: plansRes.data
    }

  } catch (err) {
    console.error('获取套餐失败:', err)
    return { success: false, message: err.message }
  }
}

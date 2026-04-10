// 云函数：更新用户信息
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { 
    nickname, 
    avatarUrl, 
    gender, 
    birthday, 
    phone, 
    notificationPreferences 
  } = event

  try {
    // 获取用户信息
    const userRes = await db.collection('users').where({ openid: OPENID }).get()
    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在' }
    }

    const userId = userRes.data[0]._id
    const now = new Date()

    // 构建更新数据
    const updateData = { updated_at: now }
    
    if (nickname !== undefined) updateData.nickname = nickname
    if (avatarUrl !== undefined) updateData.avatar_url = avatarUrl
    if (gender !== undefined) updateData.gender = gender
    if (birthday !== undefined) updateData.birthday = birthday
    if (phone !== undefined) updateData.phone = phone
    if (notificationPreferences !== undefined) updateData.notification_preferences = notificationPreferences

    // 更新用户信息
    await db.collection('users').doc(userId).update({
      data: updateData
    })

    // 获取更新后的用户信息
    const updatedUserRes = await db.collection('users').doc(userId).get()

    return {
      success: true,
      message: '更新成功',
      data: updatedUserRes.data
    }

  } catch (err) {
    console.error('更新用户信息失败:', err)
    return { success: false, message: err.message }
  }
}
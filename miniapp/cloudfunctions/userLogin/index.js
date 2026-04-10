// 云函数：用户登录
const cloud = require('wx-server-sdk')
const crypto = require('crypto')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { code } = event
  const { OPENID, UNIONID } = cloud.getWXContext()

  try {
    // 1. 获取微信session_key和openid（实际项目中需要调用微信接口）
    // 这里简化处理，直接使用云开发的OPENID
    
    // 2. 查询或创建用户
    const userRes = await db.collection('users').where({
      openid: OPENID
    }).get()

    let userId
    let isNewUser = false
    const now = new Date()

    if (userRes.data.length === 0) {
      // 新用户，创建记录
      isNewUser = true
      const newUser = {
        openid: OPENID,
        unionid: UNIONID || '',
        nickname: '',
        avatar_url: '',
        phone: '',
        member_type: 'free',
        member_expire_time: null,
        status: 1,
        created_at: now,
        updated_at: now,
        last_login_at: now
      }
      
      const addRes = await db.collection('users').add({ data: newUser })
      userId = addRes._id
    } else {
      // 更新登录时间
      userId = userRes.data[0]._id
      await db.collection('users').doc(userId).update({
        data: {
          last_login_at: now,
          updated_at: now
        }
      })
    }

    // 3. 生成token（简化版，实际应使用JWT）
    const token = generateToken(userId, OPENID)

    // 4. 获取会员信息
    const memberInfo = await getMemberInfo(userId)

    // 5. 记录登录日志（非阻塞，集合不存在也不影响登录）
    try {
      await db.collection('operation_logs').add({
        data: {
          user_type: 'user',
          user_id: userId,
          action: 'login',
          target_type: 'user',
          target_id: userId,
          detail: { is_new_user: isNewUser },
          created_at: now
        }
      })
    } catch (logErr) {
      console.warn('记录登录日志失败（不影响登录）:', logErr.message)
    }

    return {
      success: true,
      data: {
        token,
        userInfo: userRes.data[0] || { openid: OPENID },
        memberInfo,
        isNewUser
      }
    }

  } catch (err) {
    console.error('登录失败:', err)
    return {
      success: false,
      message: err.message
    }
  }
}

// 生成Token
function generateToken(userId, openid) {
  const data = `${userId}:${openid}:${Date.now()}`
  return crypto.createHash('md5').update(data).digest('hex')
}

// 获取会员信息
async function getMemberInfo(userId) {
  const userRes = await db.collection('users').doc(userId).get()
  const user = userRes.data
  
  if (!user || user.member_type === 'free') {
    return {
      memberType: 'free',
      expireTime: null,
      isExpired: true
    }
  }

  const now = new Date()
  const expireTime = user.member_expire_time ? new Date(user.member_expire_time) : null
  const isExpired = !expireTime || now > expireTime

  return {
    memberType: user.member_type,
    expireTime: user.member_expire_time,
    isExpired
  }
}

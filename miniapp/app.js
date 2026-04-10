App({
  globalData: {
    userInfo: null,
    isLogin: false,
    memberInfo: null,
    systemInfo: null
  },

  // 请替换为你的实际云开发环境ID（在微信开发者工具 → 云开发控制台 → 设置 中查看）
  cloudEnvId: 'cloudbase-5gycpc3ka9f922d4',

  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        env: this.cloudEnvId,
        traceUser: true
      })
      console.log('云开发初始化完成，环境ID:', this.cloudEnvId)
    }

    // 检查登录状态
    this.checkLoginStatus()
    
    // 获取系统信息
    this.getSystemInfo()

    // 检查会员到期提醒
    this.checkMemberExpiry()
  },

  // 检查登录状态
  checkLoginStatus() {
    const token = wx.getStorageSync('token')
    const userInfo = wx.getStorageSync('userInfo')
    
    if (token && userInfo) {
      this.globalData.isLogin = true
      this.globalData.userInfo = userInfo
      this.refreshUserInfo()
    }
  },

  // 微信登录
  wxLogin() {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res) => {
          if (res.code) {
            // 调用云函数进行登录
            wx.cloud.callFunction({
              name: 'userLogin',
              data: { code: res.code }
            }).then(result => {
              if (result.result.success) {
                const { token, userInfo, memberInfo } = result.result.data
                
                // 保存到本地
                wx.setStorageSync('token', token)
                wx.setStorageSync('userInfo', userInfo)
                
                // 更新全局数据
                this.globalData.isLogin = true
                this.globalData.userInfo = userInfo
                this.globalData.memberInfo = memberInfo
                
                resolve(result.result.data)
              } else {
                reject(new Error(result.result.message))
              }
            }).catch(reject)
          } else {
            reject(new Error('登录失败'))
          }
        },
        fail: reject
      })
    })
  },

  // 获取用户信息
  getUserProfile() {
    return new Promise((resolve, reject) => {
      wx.getUserProfile({
        desc: '用于完善用户资料',
        success: (res) => {
          const userInfo = res.userInfo
          
          // 更新用户信息
          wx.cloud.callFunction({
            name: 'updateUserInfo',
            data: { userInfo }
          }).then(() => {
            wx.setStorageSync('userInfo', userInfo)
            this.globalData.userInfo = userInfo
            resolve(userInfo)
          }).catch(reject)
        },
        fail: reject
      })
    })
  },

  // 刷新用户信息
  refreshUserInfo() {
    wx.cloud.callFunction({
      name: 'getUserInfo'
    }).then(result => {
      if (result.result.success) {
        const { userInfo, memberInfo } = result.result.data
        this.globalData.userInfo = userInfo
        this.globalData.memberInfo = memberInfo
        wx.setStorageSync('userInfo', userInfo)
      }
    }).catch(console.error)
  },

  // 获取系统信息
  getSystemInfo() {
    wx.getSystemInfo({
      success: (res) => {
        this.globalData.systemInfo = res
      }
    })
  },

  // 检查会员权限
  async checkMemberPermission() {
    const memberInfo = this.globalData.memberInfo

    // 如果已登录且有会员信息，先检查本地缓存
    if (memberInfo && memberInfo.memberType && memberInfo.memberType !== 'free') {
      const now = new Date()
      const expireTime = new Date(memberInfo.expireTime)

      // 检查日期有效性
      if (!isNaN(expireTime.getTime()) && now < expireTime) {
        return true
      }
    }

    // 调用云函数检查订阅状态
    try {
      const res = await wx.cloud.callFunction({
        name: 'checkSubscription'
      })

      if (res.result.success && res.result.data.isValid) {
        // 更新本地会员信息
        this.globalData.memberInfo = {
          memberType: res.result.data.memberType,
          expireTime: res.result.data.expireTime,
          isExpired: false
        }
        return true
      }
    } catch (err) {
      console.error('检查会员权限失败:', err)
    }

    return false
  },

  // 检查会员到期提醒（到期前7天弹窗提醒）
  checkMemberExpiry() {
    const memberInfo = this.globalData.memberInfo
    if (!memberInfo || memberInfo.memberType === 'free') return

    const now = new Date()
    const expireTime = new Date(memberInfo.expireTime)
    const daysLeft = Math.ceil((expireTime - now) / (1000 * 60 * 60 * 24))

    if (daysLeft > 0 && daysLeft <= 7) {
      // 每天只提醒一次
      const lastRemind = wx.getStorageSync('lastMemberRemind')
      const today = now.toISOString().split('T')[0]
      if (lastRemind === today) return

      wx.setStorageSync('lastMemberRemind', today)
      wx.showModal({
        title: '会员即将到期',
        content: `您的${memberInfo.memberType === 'monthly' ? '月度' : '年度'}会员还剩 ${daysLeft} 天到期，到期后将无法使用图表分析、数据导出等功能。续费可享优惠价格。`,
        confirmText: '立即续费',
        cancelText: '稍后再说',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/packageB/pages/member/member' })
          }
        }
      })

      // 同时尝试发送订阅消息（需要用户授权）
      this.sendExpirySubscribeMessage(daysLeft)
    }
  },

  // 发送会员到期订阅消息
  sendExpirySubscribeMessage(daysLeft) {
    wx.requestSubscribeMessage({
      tmplIds: ['YOUR_TEMPLATE_ID'], // 替换为实际的订阅消息模板ID
      success: (res) => {
        // 用户同意后，通过云函数发送订阅消息
        if (res['YOUR_TEMPLATE_ID'] === 'accept') {
          wx.cloud.callFunction({
            name: 'sendSubscribeMessage',
            data: {
              type: 'member_expiry',
              daysLeft: daysLeft
            }
          }).catch(console.error)
        }
      }
    })
  },

  // 显示会员提示
  showMemberTip() {
    wx.showModal({
      title: '会员功能',
      content: '该功能需要开通会员，是否前往开通？',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({ url: '/packageB/pages/member/member' })
        }
      }
    })
  },

  // 全局错误处理
  onError(msg) {
    console.error('App Error:', msg)
  },

  // 页面不存在处理
  onPageNotFound(res) {
    wx.redirectTo({ url: '/pages/index/index' })
  }
})

const app = getApp()

Page({
  data: {
    isLogin: false,
    userInfo: {},
    memberInfo: {
      memberType: 'free',
      isExpired: true
    },
    userStats: {
      reportCount: 0,
      indicatorCount: 0,
      daysCount: 0
    },
    cacheSize: '0KB'
  },

  onLoad() {
    this.loadUserInfo()
    this.calculateCacheSize()
  },

  onShow() {
    this.loadUserInfo()
    if (app.globalData.isLogin) {
      this.loadUserStats()
    }
  },

  // 加载用户信息
  loadUserInfo() {
    this.setData({
      isLogin: app.globalData.isLogin,
      userInfo: app.globalData.userInfo || {},
      memberInfo: app.globalData.memberInfo || { memberType: 'free', isExpired: true }
    })
  },

  // 加载用户统计
  async loadUserStats() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'getUserStats'
      })

      if (res.result.success) {
        this.setData({ userStats: res.result.data })
      }
    } catch (err) {
      console.error('加载统计失败:', err)
    }
  },

  // 登录
  async doLogin() {
    try {
      await app.wxLogin()
      await app.getUserProfile()
      this.loadUserInfo()
      this.loadUserStats()
    } catch (err) {
      console.error('登录失败:', err)
      wx.showToast({ title: '登录失败', icon: 'none' })
    }
  },

  // 选择头像
  chooseAvatar() {
    if (!this.data.isLogin) {
      this.doLogin()
      return
    }

    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.uploadAvatar(res.tempFiles[0].tempFilePath)
      }
    })
  },

  // 上传头像
  async uploadAvatar(filePath) {
    wx.showLoading({ title: '上传中...' })
    try {
      const uploadRes = await wx.cloud.uploadFile({
        cloudPath: `avatars/${Date.now()}.jpg`,
        filePath
      })

      // 更新用户信息
      const updateRes = await wx.cloud.callFunction({
        name: 'updateUserInfo',
        data: { avatarUrl: uploadRes.fileID }
      })

      if (!updateRes.result.success) {
        throw new Error(updateRes.result.message)
      }

      // 更新本地数据
      const userInfo = { ...this.data.userInfo, avatarUrl: uploadRes.fileID }
      this.setData({ userInfo })
      app.globalData.userInfo = userInfo
      wx.setStorageSync('userInfo', userInfo)

      wx.showToast({ title: '上传成功', icon: 'success' })
    } catch (err) {
      console.error('上传失败:', err)
      wx.showToast({ title: '上传失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  // 跳转到会员中心
  goToMember() {
    wx.navigateTo({ url: '/packageB/pages/member/member' })
  },

  // 跳转到订单
  goToOrders() {
    wx.navigateTo({ url: '/packageB/pages/order/order' })
  },

  // 跳转到图表
  goToCharts() {
    if (!app.checkMemberPermission()) {
      app.showMemberTip()
      return
    }
    wx.navigateTo({ url: '/packageA/pages/chart/chart' })
  },

  // 跳转到报告
  goToReports() {
    wx.switchTab({ url: '/pages/report/report' })
  },

  // 计算缓存大小
  calculateCacheSize() {
    wx.getStorageInfo({
      success: (res) => {
        const size = res.currentSize
        let sizeText = ''
        if (size < 1024) {
          sizeText = size + 'KB'
        } else {
          sizeText = (size / 1024).toFixed(2) + 'MB'
        }
        this.setData({ cacheSize: sizeText })
      }
    })
  },

  // 清除缓存
  clearCache() {
    wx.showModal({
      title: '清除缓存',
      content: '确定要清除本地缓存吗？不会影响您的报告数据。',
      success: (res) => {
        if (res.confirm) {
          wx.clearStorage({
            success: () => {
              wx.showToast({ title: '清除成功', icon: 'success' })
              this.setData({ cacheSize: '0KB' })
              // 重新登录
              app.globalData.isLogin = false
              app.globalData.userInfo = null
              this.loadUserInfo()
            }
          })
        }
      }
    })
  },

  // 联系客服
  contactSupport() {
    wx.openCustomerServiceChat({
      extInfo: { url: '' },
      corpId: '',
      success: () => {},
      fail: () => {
        wx.showModal({
          title: '联系客服',
          content: '客服邮箱：support@health-tracker.com',
          showCancel: false
        })
      }
    })
  },

  // 关于我们
  aboutUs() {
    wx.showModal({
      title: '关于我们',
      content: '健康指标管理是一款智能OCR识别检查报告的小程序，帮助您轻松管理健康数据。\n\n版本：v1.0.0',
      showCancel: false
    })
  },

  // 退出登录
  logout() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('token')
          wx.removeStorageSync('userInfo')
          app.globalData.isLogin = false
          app.globalData.userInfo = null
          this.loadUserInfo()
          wx.showToast({ title: '已退出', icon: 'success' })
        }
      }
    })
  }
})

const app = getApp()

Page({
  data: {
    banners: [],
    userInfo: {},
    memberInfo: {
      memberType: 'free',
      isExpired: true
    },
    recentReports: [],
    announcements: []
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    this.loadData()
  },

  onPullDownRefresh() {
    this.loadData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  async loadData() {
    // 检查登录状态
    if (!app.globalData.isLogin) {
      try {
        await app.wxLogin()
      } catch (err) {
        console.log('登录失败:', err)
      }
    }

    this.setData({
      userInfo: app.globalData.userInfo || {},
      memberInfo: app.globalData.memberInfo || { memberType: 'free', isExpired: true }
    })

    // 加载轮播图
    this.loadBanners()
    // 加载最近报告
    this.loadRecentReports()
    // 加载公告
    this.loadAnnouncements()
  },

  // 加载轮播图
  loadBanners() {
    wx.cloud.callFunction({
      name: 'getBanners'
    }).then(res => {
      if (res.result.success) {
        this.setData({ banners: res.result.data })
      }
    }).catch(err => {
      console.error('加载轮播图失败:', err)
    })
  },

  // 加载最近报告
  loadRecentReports() {
    wx.cloud.callFunction({
      name: 'getReports',
      data: { limit: 5 }
    }).then(res => {
      if (res.result.success) {
        const reports = res.result.data.map(item => ({
          ...item,
          report_date: this.formatDate(item.report_date)
        }))
        this.setData({ recentReports: reports })
      }
    }).catch(err => {
      console.error('加载报告失败:', err)
    })
  },

  // 加载公告
  loadAnnouncements() {
    wx.cloud.callFunction({
      name: 'getAnnouncements',
      data: { limit: 3 }
    }).then(res => {
      if (res.result.success) {
        const announcements = res.result.data.map(item => ({
          ...item,
          created_at: this.formatDate(item.created_at)
        }))
        this.setData({ announcements })
      }
    }).catch(err => {
      console.error('加载公告失败:', err)
      // 静默失败，不影响主流程
    })
  },

  // 格式化日期
  formatDate(dateStr) {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  },

  // 轮播图点击
  onBannerTap(e) {
    const url = e.currentTarget.dataset.url
    if (url) {
      wx.navigateTo({ url })
    }
  },

  // 跳转到上传页
  goToUpload() {
    wx.switchTab({ url: '/pages/upload/upload' })
  },

  // 跳转到报告列表
  goToReports() {
    wx.switchTab({ url: '/pages/report/report' })
  },

  // 跳转到图表页
  goToCharts() {
    if (!app.checkMemberPermission()) {
      app.showMemberTip()
      return
    }
    wx.navigateTo({ url: '/packageA/pages/chart/chart' })
  },

  // 跳转到会员页
  goToMember() {
    wx.navigateTo({ url: '/packageB/pages/member/member' })
  },

  // 跳转到报告详情
  goToReportDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/packageA/pages/report-detail/report-detail?id=${id}` })
  },

  // 跳转到公告列表
  goToNotices() {
    wx.navigateTo({ url: '/packageB/pages/notice/notice' })
  },

  // 跳转到公告详情
  goToNoticeDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/packageB/pages/notice/notice?id=${id}` })
  }
})

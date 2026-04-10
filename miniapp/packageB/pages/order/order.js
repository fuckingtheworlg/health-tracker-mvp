const app = getApp()

Page({
  data: {
    currentTab: 'all',
    orders: [],
    page: 1,
    pageSize: 10,
    hasMore: true,
    isLoading: false,
    isRefreshing: false
  },

  onLoad() {
    this.loadOrders()
  },

  onShow() {
    this.loadOrders()
  },

  // 切换标签
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({
      currentTab: tab,
      page: 1,
      orders: [],
      hasMore: true
    })
    this.loadOrders()
  },

  // 加载订单列表
  async loadOrders() {
    if (this.data.isLoading || (!this.data.hasMore && this.data.page > 1)) return

    this.setData({ isLoading: true })

    try {
      const res = await wx.cloud.callFunction({
        name: 'getOrders',
        data: {
          page: this.data.page,
          pageSize: this.data.pageSize,
          status: this.data.currentTab === 'all' ? '' : this.data.currentTab
        }
      })

      if (res.result.success) {
        const orders = res.result.data.map(item => ({
          ...item,
          created_at: this.formatDate(item.created_at),
          pay_time: item.pay_time ? this.formatDate(item.pay_time) : ''
        }))

        this.setData({
          orders: this.data.page === 1 ? orders : [...this.data.orders, ...orders],
          hasMore: orders.length === this.data.pageSize,
          isLoading: false,
          isRefreshing: false
        })
      }
    } catch (err) {
      console.error('加载订单失败:', err)
      this.setData({ isLoading: false, isRefreshing: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  // 下拉刷新
  onRefresh() {
    this.setData({
      page: 1,
      isRefreshing: true,
      hasMore: true
    })
    this.loadOrders()
  },

  // 加载更多
  loadMore() {
    if (!this.data.hasMore || this.data.isLoading) return
    this.setData({ page: this.data.page + 1 })
    this.loadOrders()
  },

  // 格式化日期
  formatDate(dateStr) {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  },

  // 取消订单
  cancelOrder(e) {
    const orderId = e.currentTarget.dataset.id
    wx.showModal({
      title: '取消订单',
      content: '确定要取消该订单吗？',
      success: (res) => {
        if (res.confirm) {
          this.doCancel(orderId)
        }
      }
    })
  },

  // 执行取消
  async doCancel(orderId) {
    wx.showLoading({ title: '取消中...' })
    try {
      const res = await wx.cloud.callFunction({
        name: 'cancelOrder',
        data: { orderId }
      })

      if (res.result.success) {
        wx.showToast({ title: '取消成功', icon: 'success' })
        this.setData({ page: 1, orders: [] })
        this.loadOrders()
      }
    } catch (err) {
      console.error('取消失败:', err)
      wx.showToast({ title: '取消失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  // 支付订单
  async payOrder(e) {
    const orderId = e.currentTarget.dataset.id
    wx.showLoading({ title: '支付中...' })

    try {
      // 获取支付参数
      const payRes = await wx.cloud.callFunction({
        name: 'getPayParams',
        data: { orderId }
      })

      if (!payRes.result.success) {
        throw new Error(payRes.result.message)
      }

      const payment = payRes.result.data

      // 调起微信支付
      await wx.requestPayment({
        timeStamp: payment.timeStamp,
        nonceStr: payment.nonceStr,
        package: payment.package,
        signType: payment.signType,
        paySign: payment.paySign
      })

      // 支付成功
      wx.showToast({ title: '支付成功', icon: 'success' })
      app.refreshUserInfo()
      
      setTimeout(() => {
        this.setData({ page: 1, orders: [] })
        this.loadOrders()
      }, 1500)

    } catch (err) {
      console.error('支付失败:', err)
      if (err.errMsg && err.errMsg.includes('cancel')) {
        wx.showToast({ title: '已取消支付', icon: 'none' })
      } else {
        wx.showToast({ title: '支付失败', icon: 'none' })
      }
    } finally {
      wx.hideLoading()
    }
  },

  // 跳转到会员中心
  goToMember() {
    wx.navigateTo({ url: '/packageB/pages/member/member' })
  }
})

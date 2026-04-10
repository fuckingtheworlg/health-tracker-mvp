const app = getApp()

Page({
  data: {
    memberInfo: {
      memberType: 'free',
      isExpired: true
    },
    membershipPlans: [],
    selectedPlan: null,
    selectedPlanPrice: 0,
    showPlans: true,
    paying: false
  },

  onLoad() {
    this.loadMemberInfo()
    this.loadMembershipPlans()
  },

  onShow() {
    this.loadMemberInfo()
  },

  // 加载会员信息
  loadMemberInfo() {
    const memberInfo = app.globalData.memberInfo || {
      memberType: 'free',
      isExpired: true
    }
    this.setData({ memberInfo })
  },

  // 加载会员套餐
  async loadMembershipPlans() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'getMembershipPlans'
      })

      if (res.result.success) {
        const plans = res.result.data.map(plan => ({
          ...plan,
          features: JSON.parse(plan.features || '[]')
        }))
        this.setData({ membershipPlans: plans })
      }
    } catch (err) {
      console.error('加载套餐失败:', err)
      // 使用默认数据
      this.setData({
        membershipPlans: [
          {
            id: 1,
            plan_name: '月度会员',
            plan_type: 'monthly',
            price: 9.90,
            original_price: 19.90,
            features: ['无限次OCR识别', '数据导出', '图表分析']
          },
          {
            id: 2,
            plan_name: '年度会员',
            plan_type: 'yearly',
            price: 99.00,
            original_price: 199.00,
            features: ['无限次OCR识别', '数据导出', '图表分析', '优先客服支持']
          }
        ]
      })
    }
  },

  // 选择套餐
  selectPlan(e) {
    const id = e.currentTarget.dataset.id
    const plan = this.data.membershipPlans.find(p => p.id === id)
    this.setData({
      selectedPlan: id,
      selectedPlanPrice: plan.price
    })
  },

  // 显示套餐
  showPlans() {
    this.setData({ showPlans: true })
  },

  // 创建订单
  async createOrder() {
    if (this.data.paying || !this.data.selectedPlan) return

    this.setData({ paying: true })
    wx.showLoading({ title: '创建订单...' })

    try {
      // 1. 创建订单
      const orderRes = await wx.cloud.callFunction({
        name: 'createOrder',
        data: {
          planId: this.data.selectedPlan
        }
      })

      if (!orderRes.result.success) {
        throw new Error(orderRes.result.message)
      }

      const { orderNo, payment } = orderRes.result.data

      // 2. 调起微信支付
      const payRes = await wx.requestPayment({
        timeStamp: payment.timeStamp,
        nonceStr: payment.nonceStr,
        package: payment.package,
        signType: payment.signType,
        paySign: payment.paySign
      })

      // 3. 支付成功，查询订单状态
      wx.showLoading({ title: '确认中...' })
      
      const checkRes = await wx.cloud.callFunction({
        name: 'checkOrderStatus',
        data: { orderNo }
      })

      if (checkRes.result.success && checkRes.result.data.status === 'paid') {
        wx.showToast({ title: '支付成功', icon: 'success' })
        
        // 刷新会员信息
        app.refreshUserInfo()
        this.loadMemberInfo()
        
        // 延迟返回
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      }

    } catch (err) {
      console.error('支付失败:', err)
      if (err.errMsg && err.errMsg.includes('cancel')) {
        wx.showToast({ title: '已取消支付', icon: 'none' })
      } else {
        wx.showToast({ title: '支付失败', icon: 'none' })
      }
    } finally {
      this.setData({ paying: false })
      wx.hideLoading()
    }
  },

  // 跳转到订单记录
  goToOrders() {
    wx.navigateTo({ url: '/packageB/pages/order/order' })
  }
})

Page({
  data: {
    notices: [],
    page: 1,
    pageSize: 10,
    hasMore: true,
    isLoading: false
  },

  onLoad() {
    this.loadNotices()
  },

  onShow() {
    this.loadNotices()
  },

  // 加载公告列表
  async loadNotices() {
    if (this.data.isLoading || (!this.data.hasMore && this.data.page > 1)) return

    this.setData({ isLoading: true })

    try {
      const res = await wx.cloud.callFunction({
        name: 'getAnnouncements',
        data: {
          page: this.data.page,
          pageSize: this.data.pageSize
        }
      })

      if (res.result.success) {
        const notices = res.result.data.map(item => ({
          ...item,
          created_at: this.formatDate(item.created_at),
          summary: this.extractSummary(item.content)
        }))

        this.setData({
          notices: this.data.page === 1 ? notices : [...this.data.notices, ...notices],
          hasMore: notices.length === this.data.pageSize,
          isLoading: false
        })
      }
    } catch (err) {
      console.error('加载公告失败:', err)
      this.setData({ isLoading: false })
    }
  },

  // 格式化日期
  formatDate(dateStr) {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now - date
    
    // 小于24小时显示相对时间
    if (diff < 24 * 60 * 60 * 1000) {
      const hours = Math.floor(diff / (60 * 60 * 1000))
      if (hours < 1) return '刚刚'
      return `${hours}小时前`
    }
    
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  },

  // 提取摘要
  extractSummary(content) {
    if (!content) return ''
    // 去除HTML标签
    const text = content.replace(/<[^>]+>/g, '')
    // 截取前100字符
    return text.length > 100 ? text.substring(0, 100) + '...' : text
  },

  // 加载更多
  loadMore() {
    if (!this.data.hasMore || this.data.isLoading) return
    this.setData({ page: this.data.page + 1 })
    this.loadNotices()
  },

  // 查看详情
  viewDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/notice/notice-detail?id=${id}`
    })
  }
})

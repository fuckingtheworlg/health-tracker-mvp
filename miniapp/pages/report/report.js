const app = getApp()

Page({
  data: {
    reports: [],
    currentFilter: 'all',
    searchKeyword: '',
    page: 1,
    pageSize: 10,
    hasMore: true,
    isLoading: false,
    isRefreshing: false
  },

  onLoad() {
    this.loadReports()
  },

  onShow() {
    this.loadReports()
  },

  // 设置筛选
  setFilter(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      currentFilter: type,
      page: 1,
      reports: [],
      hasMore: true
    })
    this.loadReports()
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value })
  },

  // 搜索
  onSearch() {
    this.setData({
      page: 1,
      reports: [],
      hasMore: true
    })
    this.loadReports()
  },

  // 清空搜索
  clearSearch() {
    this.setData({
      searchKeyword: '',
      page: 1,
      reports: [],
      hasMore: true
    })
    this.loadReports()
  },

  // 加载报告列表
  async loadReports() {
    if (this.data.isLoading || (!this.data.hasMore && this.data.page > 1)) return

    this.setData({ isLoading: true })

    try {
      const res = await wx.cloud.callFunction({
        name: 'getReports',
        data: {
          page: this.data.page,
          pageSize: this.data.pageSize,
          filter: this.data.currentFilter,
          keyword: this.data.searchKeyword
        }
      })

      if (res.result.success) {
        const reports = res.result.data.map(item => ({
          ...item,
          report_date: this.formatDate(item.report_date)
        }))

        this.setData({
          reports: this.data.page === 1 ? reports : [...this.data.reports, ...reports],
          hasMore: reports.length === this.data.pageSize,
          isLoading: false,
          isRefreshing: false
        })
      }
    } catch (err) {
      console.error('加载报告失败:', err)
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
    this.loadReports()
  },

  // 加载更多
  loadMore() {
    if (!this.data.hasMore || this.data.isLoading) return
    this.setData({ page: this.data.page + 1 })
    this.loadReports()
  },

  // 格式化日期
  formatDate(dateStr) {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  },

  // 跳转到详情
  goToDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/packageA/pages/report-detail/report-detail?id=${id}` })
  },

  // 查看图表
  viewChart(e) {
    if (!app.checkMemberPermission()) {
      app.showMemberTip()
      return
    }
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/packageA/pages/chart/chart?reportId=${id}` })
  },

  // 导出报告
  exportReport(e) {
    if (!app.checkMemberPermission()) {
      app.showMemberTip()
      return
    }
    const id = e.currentTarget.dataset.id
    wx.showActionSheet({
      itemList: ['导出为Excel', '导出为PDF'],
      success: (res) => {
        const format = res.tapIndex === 0 ? 'excel' : 'pdf'
        this.doExport(id, format)
      }
    })
  },

  // 执行导出
  async doExport(reportId, format) {
    wx.showLoading({ title: '导出中...' })
    try {
      const res = await wx.cloud.callFunction({
        name: 'exportData',
        data: { reportId, format }
      })

      if (res.result.success) {
        // 下载文件
        const downloadRes = await wx.downloadFile({
          url: res.result.data.fileUrl
        })

        if (downloadRes.statusCode === 200) {
          wx.openDocument({
            filePath: downloadRes.tempFilePath,
            showMenu: true
          })
        }
      }
    } catch (err) {
      console.error('导出失败:', err)
      wx.showToast({ title: '导出失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  // 删除报告
  deleteReport(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '删除后无法恢复，是否继续？',
      confirmColor: '#ef4444',
      success: (res) => {
        if (res.confirm) {
          this.doDelete(id)
        }
      }
    })
  },

  // 执行删除
  async doDelete(reportId) {
    wx.showLoading({ title: '删除中...' })
    try {
      const res = await wx.cloud.callFunction({
        name: 'deleteReport',
        data: { reportId }
      })

      if (res.result.success) {
        wx.showToast({ title: '删除成功', icon: 'success' })
        // 刷新列表
        this.setData({ page: 1, reports: [] })
        this.loadReports()
      }
    } catch (err) {
      console.error('删除失败:', err)
      wx.showToast({ title: '删除失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  // 跳转到上传
  goToUpload() {
    wx.switchTab({ url: '/pages/upload/upload' })
  }
})

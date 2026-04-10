const app = getApp()

Page({
  data: {
    reportId: '',
    report: {},
    indicators: [],
    isEditing: false,
    editingIndex: -1,
    editedIndicators: [],
    editedRemark: '',
    normalCount: 0,
    abnormalCount: 0
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ reportId: options.id })
      this.loadIndicatorDict()
      this.loadReportDetail()
    }
  },

  onShow() {
    if (this.data.reportId) {
      this.loadReportDetail()
    }
  },

  async loadIndicatorDict() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'getIndicatorDict'
      })
      if (res.result.success) {
        const dict = {}
        for (const item of res.result.data) {
          dict[item.indicator_code || item.code] = {
            name: item.indicator_name || item.name,
            min: item.reference_min,
            max: item.reference_max,
            unit: item.unit
          }
        }
        this.indicatorRanges = dict
      }
    } catch (err) {
      console.error('加载指标字典失败:', err)
      this.indicatorRanges = {}
    }
  },

  async loadReportDetail() {
    wx.showLoading({ title: '加载中...' })
    try {
      const res = await wx.cloud.callFunction({
        name: 'getReportDetail',
        data: { reportId: this.data.reportId }
      })

      if (res.result.success) {
        const report = res.result.data.report
        let indicators = res.result.data.indicators || []

        // 去重处理：同一指标编码只保留最新的一条
        indicators = this._deduplicateIndicators(indicators)

        const normalCount = indicators.filter(i => i.status === 'normal').length
        const abnormalCount = indicators.filter(i => i.status !== 'normal').length

        this.setData({
          report: {
            ...report,
            report_date: this.formatDate(report.report_date)
          },
          indicators,
          normalCount,
          abnormalCount,
          editedIndicators: JSON.parse(JSON.stringify(indicators)),
          editedRemark: report.remark || ''
        })
      }
    } catch (err) {
      console.error('加载报告详情失败:', err)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  _deduplicateIndicators(indicators) {
    const seen = new Map()
    for (const ind of indicators) {
      const code = ind.indicator_code
      if (!code) continue
      const existing = seen.get(code)
      if (!existing) {
        seen.set(code, ind)
      } else {
        // 手动修正的优先；否则取较新的
        if (ind.is_manual === 1 && existing.is_manual !== 1) {
          seen.set(code, ind)
        } else if (ind.updated_at > existing.updated_at) {
          seen.set(code, ind)
        }
      }
    }
    return Array.from(seen.values())
  },

  formatDate(dateStr) {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return dateStr
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  },

  previewImage(e) {
    const index = e.currentTarget.dataset.index
    const urls = this.data.report.image_urls || []
    if (urls.length === 0) return
    wx.previewImage({
      current: urls[index] || urls[0],
      urls: urls
    })
  },

  toggleEdit() {
    if (this.data.isEditing) {
      this.setData({
        isEditing: false,
        editedIndicators: JSON.parse(JSON.stringify(this.data.indicators)),
        editedRemark: this.data.report.remark || ''
      })
    } else {
      this.setData({ isEditing: true })
    }
  },

  onValueChange(e) {
    const index = e.currentTarget.dataset.index
    const value = e.detail.value
    const indicators = this.data.indicators

    indicators[index].indicator_value = value
    indicators[index].status = this.calculateStatus(indicators[index].indicator_code, value)
    indicators[index].is_manual = 1

    this.setData({ indicators })
  },

  onLongPressIndicator(e) {
    const index = e.currentTarget.dataset.index
    wx.showActionSheet({
      itemList: ['编辑数值', '删除指标'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.setData({ editingIndex: index, isEditing: true })
        } else if (res.tapIndex === 1) {
          this.deleteIndicator(index)
        }
      }
    })
  },

  onEditBlur() {
    this.setData({ editingIndex: -1 })
    this.saveChanges()
  },

  deleteIndicator(index) {
    const indicator = this.data.indicators[index]
    if (!indicator) return
    wx.showModal({
      title: '确认删除',
      content: `确定删除指标「${indicator.indicator_name}」？`,
      success: (res) => {
        if (res.confirm) {
          const indicators = this.data.indicators
          indicators.splice(index, 1)
          this.setData({ indicators })
          this.saveChanges()
        }
      }
    })
  },

  onRemarkChange(e) {
    this.setData({ editedRemark: e.detail.value })
  },

  calculateStatus(code, value) {
    const ranges = this.indicatorRanges || {}
    const range = ranges[code]
    if (!range) return 'normal'

    const numValue = parseFloat(value)
    if (isNaN(numValue)) return 'normal'

    if (range.min !== undefined && range.min !== null && numValue < range.min) return 'abnormal_low'
    if (range.max !== undefined && range.max !== null && numValue > range.max) return 'abnormal_high'
    return 'normal'
  },

  async saveChanges() {
    wx.showLoading({ title: '保存中...' })
    try {
      const res = await wx.cloud.callFunction({
        name: 'updateReport',
        data: {
          reportId: this.data.reportId,
          indicators: this.data.indicators,
          remark: this.data.editedRemark
        }
      })

      if (res.result.success) {
        wx.showToast({ title: '保存成功', icon: 'success' })
        this.setData({ isEditing: false, editingIndex: -1 })
        this.loadReportDetail()
      } else {
        wx.showToast({ title: res.result.message || '保存失败', icon: 'none' })
      }
    } catch (err) {
      console.error('保存失败:', err)
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  async retryOCR() {
    wx.showModal({
      title: '重新识别',
      content: '重新识别将覆盖当前自动识别的指标（手动修正的不受影响），确认继续？',
      success: async (modalRes) => {
        if (!modalRes.confirm) return

        wx.showLoading({ title: '正在识别...' })
        try {
          const res = await wx.cloud.callFunction({
            name: 'ocrRecognition',
            data: { reportId: this.data.reportId }
          })

          if (res.result && res.result.success) {
            const count = res.result.data ? res.result.data.indicatorCount : 0
            wx.showToast({ title: `识别完成，共${count}个指标`, icon: 'success' })
            this.loadReportDetail()
          } else {
            const msg = (res.result && res.result.message) || '识别失败'
            wx.showToast({ title: msg, icon: 'none' })
          }
        } catch (err) {
          console.error('重新识别失败:', err)
          wx.showToast({ title: '识别服务暂不可用', icon: 'none' })
        } finally {
          wx.hideLoading()
        }
      }
    })
  },

  viewChart() {
    wx.navigateTo({
      url: `/packageA/pages/chart/chart?reportId=${this.data.reportId}`
    })
  },

  exportReport() {
    wx.showActionSheet({
      itemList: ['导出为Excel', '导出为PDF'],
      success: (res) => {
        const format = res.tapIndex === 0 ? 'excel' : 'pdf'
        this.doExport(format)
      }
    })
  },

  async doExport(format) {
    wx.showLoading({ title: '导出中...' })
    try {
      console.log('[导出] 开始导出, reportId:', this.data.reportId, 'format:', format)
      const res = await wx.cloud.callFunction({
        name: 'exportData',
        data: {
          reportId: this.data.reportId,
          format
        }
      })

      console.log('[导出] 云函数返回:', res.result.success, res.result.message || '')

      if (res.result.success) {
        const fileUrl = res.result.data.fileUrl
        const fileName = res.result.data.fileName || '检查报告.csv'
        console.log('[导出] 下载文件:', fileUrl)

        wx.downloadFile({
          url: fileUrl,
          success: (downloadRes) => {
            console.log('[导出] 下载完成, statusCode:', downloadRes.statusCode, 'path:', downloadRes.tempFilePath)
            wx.hideLoading()

            if (downloadRes.statusCode === 200) {
              // 先保存到本地，再提示用户
              wx.saveFile({
                tempFilePath: downloadRes.tempFilePath,
                success: (saveRes) => {
                  console.log('[导出] 保存成功:', saveRes.savedFilePath)
                  wx.showModal({
                    title: '导出成功',
                    content: `已导出 ${res.result.data.indicatorCount} 个指标数据。点击"查看文件"可打开，右上角菜单可转发到微信文件助手。`,
                    confirmText: '查看文件',
                    cancelText: '关闭',
                    success: (modalRes) => {
                      if (modalRes.confirm) {
                        wx.openDocument({
                          filePath: saveRes.savedFilePath,
                          fileType: 'xls',
                          showMenu: true,
                          fail: (err) => {
                            console.error('[导出] 打开文件失败:', err)
                            wx.showToast({ title: '无法打开文件，请从聊天记录中查看', icon: 'none' })
                          }
                        })
                      }
                    }
                  })
                },
                fail: (err) => {
                  console.error('[导出] 保存文件失败:', err)
                  wx.openDocument({
                    filePath: downloadRes.tempFilePath,
                    fileType: 'xls',
                    showMenu: true
                  })
                }
              })
            } else {
              wx.showToast({ title: '下载失败', icon: 'none' })
            }
          },
          fail: (err) => {
            console.error('[导出] 下载失败:', err)
            wx.hideLoading()
            wx.showToast({ title: '下载失败，请重试', icon: 'none' })
          }
        })
      } else {
        wx.hideLoading()
        wx.showToast({ title: res.result.message || '导出失败', icon: 'none' })
      }
    } catch (err) {
      console.error('[导出] 异常:', err)
      wx.hideLoading()
      wx.showToast({ title: '导出失败', icon: 'none' })
    }
  },

  addIndicator() {
    wx.navigateTo({
      url: `/packageA/pages/indicator/indicator?reportId=${this.data.reportId}&mode=add`
    })
  }
})

Page({
  data: {
    reportId: '',
    indicatorDict: [],
    selectedIndicator: null,
    indicatorValue: '',
    status: 'normal',
    canSave: false
  },

  onLoad(options) {
    if (options.reportId) {
      this.setData({ reportId: options.reportId })
    }
    this.loadIndicatorDict()
  },

  // 加载指标字典
  async loadIndicatorDict() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'getIndicatorDict'
      })

      if (res.result.success) {
        this.setData({ indicatorDict: res.result.data })
      }
    } catch (err) {
      console.error('加载指标字典失败:', err)
      // 使用默认数据
      this.setData({
        indicatorDict: [
          { indicator_code: 'WBC', indicator_name: '白细胞计数', unit: '10^9/L', reference_range: '4.0-10.0', description: '白细胞总数，反映机体免疫状态' },
          { indicator_code: 'RBC', indicator_name: '红细胞计数', unit: '10^12/L', reference_range: '3.5-5.5', description: '红细胞总数' },
          { indicator_code: 'HGB', indicator_name: '血红蛋白', unit: 'g/L', reference_range: '110-160', description: '血红蛋白浓度' },
          { indicator_code: 'PLT', indicator_name: '血小板计数', unit: '10^9/L', reference_range: '100-300', description: '血小板总数' },
          { indicator_code: 'GLU', indicator_name: '血糖', unit: 'mmol/L', reference_range: '3.9-6.1', description: '空腹血糖' },
          { indicator_code: 'TC', indicator_name: '总胆固醇', unit: 'mmol/L', reference_range: '3.0-5.7', description: '总胆固醇' },
          { indicator_code: 'TG', indicator_name: '甘油三酯', unit: 'mmol/L', reference_range: '0.4-1.7', description: '甘油三酯' },
          { indicator_code: 'ALT', indicator_name: '谷丙转氨酶', unit: 'U/L', reference_range: '0-40', description: '肝功能指标' },
          { indicator_code: 'CREA', indicator_name: '肌酐', unit: 'μmol/L', reference_range: '44-133', description: '肾功能指标' },
          { indicator_code: 'UA', indicator_name: '尿酸', unit: 'μmol/L', reference_range: '208-428', description: '尿酸' }
        ]
      })
    }
  },

  // 选择指标
  onIndicatorChange(e) {
    const index = e.detail.value
    const indicator = this.data.indicatorDict[index]
    this.setData({
      selectedIndicator: indicator
    })
    this.checkCanSave()
  },

  // 输入值
  onValueInput(e) {
    const value = e.detail.value
    this.setData({ indicatorValue: value })
    this.calculateStatus(value)
    this.checkCanSave()
  },

  // 计算状态
  calculateStatus(value) {
    if (!value || !this.data.selectedIndicator) {
      this.setData({ status: 'normal' })
      return
    }

    const rangeStr = this.data.selectedIndicator.reference_range
    const [min, max] = rangeStr.split('-').map(v => parseFloat(v))
    const numValue = parseFloat(value)

    if (isNaN(numValue)) {
      this.setData({ status: 'normal' })
      return
    }

    if (numValue < min) {
      this.setData({ status: 'abnormal_low' })
    } else if (numValue > max) {
      this.setData({ status: 'abnormal_high' })
    } else {
      this.setData({ status: 'normal' })
    }
  },

  // 检查是否可以保存
  checkCanSave() {
    const canSave = this.data.selectedIndicator && this.data.indicatorValue
    this.setData({ canSave })
  },

  // 保存指标
  async saveIndicator() {
    if (!this.data.canSave) return

    wx.showLoading({ title: '保存中...' })

    try {
      const res = await wx.cloud.callFunction({
        name: 'addIndicator',
        data: {
          reportId: this.data.reportId,
          indicatorCode: this.data.selectedIndicator.indicator_code,
          indicatorName: this.data.selectedIndicator.indicator_name,
          indicatorValue: this.data.indicatorValue,
          unit: this.data.selectedIndicator.unit,
          referenceRange: this.data.selectedIndicator.reference_range,
          status: this.data.status
        }
      })

      if (res.result.success) {
        wx.showToast({ title: '保存成功', icon: 'success' })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      }
    } catch (err) {
      console.error('保存失败:', err)
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  }
})

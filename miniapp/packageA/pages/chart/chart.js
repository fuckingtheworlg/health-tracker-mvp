const echarts = require('../../components/echarts-for-weixin/echarts')
const app = getApp()

Page({
  data: {
    reportId: '',
    indicatorList: [],
    userIndicatorCodes: [],
    selectedIndicator: '',
    currentIndicator: {},
    timeRanges: ['最近3个月', '最近6个月', '最近1年', '全部'],
    timeRangeIndex: 0,
    chartType: 'line',
    chartData: [],
    historyData: [],
    statistics: { count: 0, avg: '--', max: '--', min: '--', trend: '' },
    currentValue: null,
    healthAdvice: '',
    noData: false,
    ec: {
      lazyLoad: true
    }
  },

  onLoad(options) {
    if (options.reportId) {
      this.setData({ reportId: options.reportId })
    }
    this.loadUserIndicators()
  },

  onReady() {
    this.ecComponent = this.selectComponent('#trendChart')
  },

  // 加载用户实际拥有的指标（而非全部字典）
  async loadUserIndicators() {
    wx.showLoading({ title: '加载中...' })
    try {
      // 先获取用户实际有数据的指标编码
      const userStatsRes = await wx.cloud.callFunction({
        name: 'getUserStats',
        data: { type: 'indicator_codes' }
      })

      let userCodes = []
      if (userStatsRes.result && userStatsRes.result.success && userStatsRes.result.data) {
        userCodes = userStatsRes.result.data.codes || []
      }

      // 获取指标字典
      const dictRes = await wx.cloud.callFunction({
        name: 'getIndicatorDict'
      })

      if (dictRes.result.success && dictRes.result.data.length > 0) {
        const allDict = dictRes.result.data.map(item => ({
          code: item.indicator_code || item.code,
          name: item.indicator_name || item.name,
          unit: item.unit || '',
          category: item.category || '',
          referenceRange: `${item.reference_min}-${item.reference_max}`,
          min: item.reference_min,
          max: item.reference_max
        }))

        // 筛选用户有数据的指标；如果获取用户指标失败则显示全部
        let displayList
        if (userCodes.length > 0) {
          displayList = allDict.filter(item => userCodes.includes(item.code))
          // 如果筛选后为空（可能是编码不匹配），显示全部
          if (displayList.length === 0) displayList = allDict
        } else {
          displayList = allDict
        }

        this.setData({
          indicatorList: displayList,
          userIndicatorCodes: userCodes,
          selectedIndicator: displayList[0].code,
          currentIndicator: displayList[0]
        })
        this.loadChartData()
      }
    } catch (err) {
      console.error('加载指标列表失败:', err)
      this.setData({ noData: true })
    } finally {
      wx.hideLoading()
    }
  },

  selectIndicator(e) {
    const code = e.currentTarget.dataset.code
    const indicator = this.data.indicatorList.find(item => item.code === code)
    if (!indicator) return
    this.setData({
      selectedIndicator: code,
      currentIndicator: indicator,
      noData: false
    })
    this.loadChartData()
  },

  onTimeRangeChange(e) {
    this.setData({ timeRangeIndex: e.detail.value })
    this.loadChartData()
  },

  switchChartType() {
    const newType = this.data.chartType === 'line' ? 'bar' : 'line'
    this.setData({ chartType: newType })
    this.updateChart()
  },

  async loadChartData() {
    wx.showLoading({ title: '加载中...' })
    try {
      const days = [90, 180, 365, 0][this.data.timeRangeIndex]

      const res = await wx.cloud.callFunction({
        name: 'getIndicatorTrend',
        data: {
          indicatorCode: this.data.selectedIndicator,
          days: days,
          reportId: this.data.reportId
        }
      })

      if (res.result.success) {
        const data = res.result.data
        const chartData = data.chartData || []
        const statistics = data.statistics || { count: 0, avg: '--', max: '--', min: '--' }

        // 生成趋势描述
        if (chartData.length >= 2) {
          const latest = chartData[chartData.length - 1].value
          const previous = chartData[chartData.length - 2].value
          const ind = this.data.currentIndicator
          if (previous > 0) {
            const changeRate = ((latest - previous) / previous * 100).toFixed(1)
            const direction = changeRate > 0 ? '上升' : '下降'
            statistics.trend = `最近一次${ind.name}为 ${latest}${ind.unit}，较上次${direction} ${Math.abs(changeRate)}%`
          }
        }

        this.setData({
          chartData: chartData,
          historyData: data.historyData || [],
          statistics: statistics,
          currentValue: data.currentValue,
          healthAdvice: data.healthAdvice || '',
          noData: chartData.length === 0
        })
        this.updateChart()
      } else {
        this.setData({ noData: true })
      }
    } catch (err) {
      console.error('加载图表数据失败:', err)
      this.setData({ noData: true })
    } finally {
      wx.hideLoading()
    }
  },

  updateChart() {
    console.log('[chart] updateChart called, this.chart=', !!this.chart, 'ecComponent=', !!this.ecComponent)
    const { chartData, currentIndicator, chartType } = this.data
    console.log('[chart] chartData length=', chartData ? chartData.length : 0)

    if (!chartData || chartData.length === 0) {
      console.log('[chart] 无数据，跳过渲染')
      return
    }

    const dates = chartData.map(item => item.date)
    const values = chartData.map(item => item.value)

    const seriesConfig = chartType === 'line' ? {
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 8,
      lineStyle: { color: '#07c160', width: 3 },
      itemStyle: { color: '#07c160', borderWidth: 2, borderColor: '#fff' },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(7, 193, 96, 0.3)' },
            { offset: 1, color: 'rgba(7, 193, 96, 0.05)' }
          ]
        }
      }
    } : {
      type: 'bar',
      barWidth: '40%',
      itemStyle: {
        color: function(params) {
          const val = params.value
          const min = currentIndicator.min
          const max = currentIndicator.max
          if (min != null && val < min) return '#ef4444'
          if (max != null && val > max) return '#ef4444'
          return '#07c160'
        },
        borderRadius: [4, 4, 0, 0]
      }
    }

    // 参考范围红色虚线
    const markLineData = []
    if (currentIndicator.max != null) {
      markLineData.push({
        yAxis: currentIndicator.max,
        label: { formatter: '上限', color: '#ef4444', fontSize: 10 },
        lineStyle: { color: '#ef4444', type: 'dashed', width: 2 }
      })
    }
    if (currentIndicator.min != null) {
      markLineData.push({
        yAxis: currentIndicator.min,
        label: { formatter: '下限', color: '#ef4444', fontSize: 10 },
        lineStyle: { color: '#ef4444', type: 'dashed', width: 2 }
      })
    }

    const option = {
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true
      },
      tooltip: {
        trigger: 'axis',
        formatter: function(params) {
          const p = params[0]
          let tip = `${p.name}\n${p.value} ${currentIndicator.unit}`
          if (currentIndicator.min != null && p.value < currentIndicator.min) tip += ' (偏低)'
          if (currentIndicator.max != null && p.value > currentIndicator.max) tip += ' (偏高)'
          return tip
        }
      },
      xAxis: {
        type: 'category',
        boundaryGap: chartType === 'bar',
        data: dates,
        axisLine: { lineStyle: { color: '#e5e7eb' } },
        axisLabel: { color: '#6b7280', fontSize: 10, rotate: dates.length > 8 ? 45 : 0 }
      },
      yAxis: {
        type: 'value',
        name: currentIndicator.unit,
        nameTextStyle: { color: '#6b7280', fontSize: 10 },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: '#f3f4f6' } },
        axisLabel: { color: '#6b7280', fontSize: 10 }
      },
      series: [{
        name: currentIndicator.name,
        ...seriesConfig,
        data: values,
        markLine: {
          silent: true,
          data: markLineData
        }
      }]
    }

    if (this.chart) {
      console.log('[chart] 已有chart实例，直接setOption')
      this.chart.setOption(option, true)
      return
    }

    if (!this.ecComponent) {
      this.ecComponent = this.selectComponent('#trendChart')
      console.log('[chart] selectComponent结果:', !!this.ecComponent)
    }
    if (!this.ecComponent) {
      console.error('[chart] ecComponent不存在，无法初始化图表')
      return
    }

    console.log('[chart] 调用 ecComponent.init, echarts版本:', echarts.version)
    try {
      this.ecComponent.init(echarts, (canvas, width, height, dpr) => {
        console.log('[chart] init回调, canvas=', !!canvas, 'w=', width, 'h=', height, 'dpr=', dpr)
        try {
          const chart = echarts.init(canvas, null, { width, height, devicePixelRatio: dpr })
          console.log('[chart] echarts.init成功')
          canvas.setChart(chart)
          chart.setOption(option)
          console.log('[chart] setOption成功')
          this.chart = chart
          return chart
        } catch (e) {
          console.error('[chart] echarts.init失败:', e.message, e.stack)
        }
      })
    } catch (e) {
      console.error('[chart] ecComponent.init失败:', e.message, e.stack)
    }
  },

  // 保存图表到相册
  saveChart() {
    if (!this.ecComponent) return
    wx.canvasToTempFilePath({
      canvas: this.ecComponent.canvas,
      success: (res) => {
        wx.saveImageToPhotosAlbum({
          filePath: res.tempFilePath,
          success: () => {
            wx.showToast({ title: '已保存到相册', icon: 'success' })
          },
          fail: () => {
            wx.showToast({ title: '保存失败，请授权相册权限', icon: 'none' })
          }
        })
      }
    })
  }
})

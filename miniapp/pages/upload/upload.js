const app = getApp()

const MAX_IMAGE_COUNT = 10

Page({
  data: {
    images: [],
    uploading: false,
    uploadProgress: 0,
    progressText: '',
    reportName: '',
    reportDate: '',
    hospitalName: '',
    department: '',
    maxSize: 5 * 1024 * 1024,
    maxImageCount: MAX_IMAGE_COUNT,
    allowedFormats: ['jpg', 'jpeg', 'png']
  },

  onLoad() {
    const today = new Date().toISOString().split('T')[0]
    this.setData({ reportDate: today })
  },

  chooseImage() {
    const remainingCount = MAX_IMAGE_COUNT - this.data.images.length
    if (remainingCount <= 0) {
      wx.showToast({ title: `最多选择${MAX_IMAGE_COUNT}张图片`, icon: 'none' })
      return
    }

    wx.showActionSheet({
      itemList: ['拍照', '从相册选择'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.takePhoto()
        } else {
          this.selectFromAlbum(remainingCount)
        }
      }
    })
  },

  takePhoto() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['camera'],
      success: (res) => {
        this.processImages(res.tempFiles)
      }
    })
  },

  selectFromAlbum(count) {
    wx.chooseMedia({
      count: Math.min(count, 9),
      mediaType: ['image'],
      sourceType: ['album'],
      success: (res) => {
        this.processImages(res.tempFiles)
      }
    })
  },

  processImages(tempFiles) {
    const validImages = []
    let skippedCount = 0

    for (const file of tempFiles) {
      if (file.size > this.data.maxSize) {
        skippedCount++
        continue
      }

      const ext = file.tempFilePath.split('.').pop().toLowerCase()
      if (!this.data.allowedFormats.includes(ext)) {
        skippedCount++
        continue
      }

      validImages.push({
        path: file.tempFilePath,
        size: file.size,
        name: file.tempFilePath.split('/').pop()
      })
    }

    if (skippedCount > 0) {
      wx.showToast({
        title: `${skippedCount}张图片不符合要求（仅支持JPG/PNG，≤5MB）`,
        icon: 'none',
        duration: 2000
      })
    }

    if (validImages.length > 0) {
      const total = this.data.images.length + validImages.length
      if (total > MAX_IMAGE_COUNT) {
        const allowed = MAX_IMAGE_COUNT - this.data.images.length
        validImages.splice(allowed)
        wx.showToast({ title: `最多选择${MAX_IMAGE_COUNT}张，已截取前${allowed}张`, icon: 'none' })
      }

      this.compressImages(validImages).then(compressed => {
        this.setData({
          images: [...this.data.images, ...compressed]
        })
      })
    }
  },

  async compressImages(images) {
    const compressed = []
    for (const img of images) {
      if (img.size > 1 * 1024 * 1024) {
        try {
          const res = await new Promise((resolve, reject) => {
            wx.compressImage({
              src: img.path,
              quality: 90,
              success: resolve,
              fail: reject
            })
          })
          compressed.push({
            path: res.tempFilePath,
            size: img.size,
            name: img.name,
            compressed: true
          })
        } catch (err) {
          compressed.push(img)
        }
      } else {
        compressed.push(img)
      }
    }
    return compressed
  },

  deleteImage(e) {
    const index = e.currentTarget.dataset.index
    const images = this.data.images
    images.splice(index, 1)
    this.setData({ images })
  },

  previewImage(e) {
    const index = e.currentTarget.dataset.index
    const urls = this.data.images.map(img => img.path)
    wx.previewImage({
      current: urls[index],
      urls: urls
    })
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset
    this.setData({ [field]: e.detail.value })
  },

  onDateChange(e) {
    this.setData({ reportDate: e.detail.value })
  },

  async startUpload() {
    if (this.data.images.length === 0) {
      wx.showToast({ title: '请选择至少一张图片', icon: 'none' })
      return
    }

    this.setData({ uploading: true, uploadProgress: 0, progressText: '准备上传...' })

    try {
      // 1. 上传图片到云存储
      this.setData({ progressText: '正在上传图片...' })
      const imageUrls = await this.uploadImagesToCloud()

      // 2. 创建报告记录
      this.setData({ uploadProgress: 50, progressText: '正在创建报告...' })
      const reportId = await this.createReport(imageUrls)

      // 3. 开始OCR识别
      this.setData({ uploadProgress: 60, progressText: '正在识别报告内容...' })
      const ocrResult = await this.startOCR(reportId)

      this.setData({ uploadProgress: 100, progressText: '识别完成' })

      // 更新今日上传次数（非会员）
      const isMember = await app.checkMemberPermission()
      if (!isMember) {
        const todayCount = wx.getStorageSync('todayUploadCount') || 0
        wx.setStorageSync('todayUploadCount', todayCount + 1)
      }

      // 清空已上传的图片
      this.setData({ images: [], reportName: '', hospitalName: '', department: '' })

      // 跳转到报告详情页
      setTimeout(() => {
        wx.navigateTo({
          url: `/packageA/pages/report-detail/report-detail?id=${reportId}`
        })
      }, 800)

    } catch (error) {
      console.error('上传失败:', error)
      wx.showToast({ title: error.message || '上传失败，请重试', icon: 'none' })
    } finally {
      this.setData({ uploading: false, progressText: '' })
    }
  },

  uploadImagesToCloud() {
    return new Promise((resolve, reject) => {
      const { images } = this.data
      const uploadedUrls = []
      let completedCount = 0
      let hasError = false

      images.forEach((image, index) => {
        const cloudPath = `reports/${Date.now()}_${index}.${image.path.split('.').pop()}`

        wx.cloud.uploadFile({
          cloudPath,
          filePath: image.path,
          success: (res) => {
            if (!hasError) {
              uploadedUrls[index] = res.fileID
              completedCount++

              const progress = 10 + Math.round((completedCount / images.length) * 40)
              this.setData({
                uploadProgress: progress,
                progressText: `上传图片 ${completedCount}/${images.length}...`
              })

              if (completedCount === images.length) {
                resolve(uploadedUrls.filter(Boolean))
              }
            }
          },
          fail: (err) => {
            console.error('图片上传失败:', err)
            hasError = true
            reject(new Error('图片上传失败，请检查网络后重试'))
          }
        })
      })
    })
  },

  createReport(imageUrls) {
    return new Promise((resolve, reject) => {
      wx.cloud.callFunction({
        name: 'createReport',
        data: {
          reportName: this.data.reportName || '检查报告',
          reportDate: this.data.reportDate,
          hospitalName: this.data.hospitalName,
          department: this.data.department,
          imageUrls: imageUrls
        }
      }).then(res => {
        if (res.result.success) {
          resolve(res.result.data.reportId)
        } else {
          reject(new Error(res.result.message || '创建报告失败'))
        }
      }).catch(err => {
        reject(new Error('创建报告失败: ' + err.message))
      })
    })
  },

  startOCR(reportId) {
    return new Promise((resolve, reject) => {
      wx.cloud.callFunction({
        name: 'ocrRecognition',
        data: { reportId }
      }).then(res => {
        this.setData({ uploadProgress: 95 })

        if (res.result && res.result.success) {
          const data = res.result.data
          if (data.indicatorCount === 0) {
            wx.showModal({
              title: '识别提示',
              content: '未能识别到有效指标，可能是图片不清晰或报告格式暂不支持。您可以在报告详情中手动添加指标。',
              confirmText: '查看详情',
              cancelText: '知道了'
            })
          } else if (data.indicatorCount < 3) {
            wx.showModal({
              title: '识别提示',
              content: `识别到 ${data.indicatorCount} 个指标（其中 ${data.abnormalCount || 0} 个异常）。结果可能不完整，您可以在报告详情中补充。`,
              confirmText: '查看详情',
              cancelText: '知道了'
            })
          } else {
            wx.showToast({
              title: `成功识别 ${data.indicatorCount} 个指标`,
              icon: 'success',
              duration: 1500
            })
          }
          resolve(res)
        } else {
          const msg = (res.result && res.result.message) || '识别未返回有效结果'
          wx.showModal({
            title: '识别提示',
            content: msg + '。您可以在报告详情中手动添加指标。',
            confirmText: '查看详情',
            cancelText: '知道了'
          })
          resolve(res)
        }
      }).catch(err => {
        console.error('OCR识别异常:', err)
        wx.showModal({
          title: '识别失败',
          content: '识别服务暂时不可用，您可以稍后在报告详情中重新识别或手动添加指标。',
          confirmText: '查看详情',
          cancelText: '知道了'
        })
        resolve(null)
      })
    })
  }
})

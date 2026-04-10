// 云函数：腾讯云OCR识别服务
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

// 初始化腾讯云 OCR 客户端（使用精简OCR专用包）
const OcrClient = require('tencentcloud-sdk-nodejs-ocr').ocr.v20181119.Client

// 密钥配置（优先环境变量，备用硬编码——上线前务必改为环境变量）
const clientConfig = {
  credential: {
    secretId: process.env.TENCENT_SECRET_ID || '',
    secretKey: process.env.TENCENT_SECRET_KEY || ''
  },
  region: process.env.REGION || 'ap-guangzhou',
  profile: {
    httpProfile: {
      endpoint: "ocr.tencentcloudapi.com",
    },
  }
}

const client = new OcrClient(clientConfig)

exports.main = async (event, context) => {
  const { imageUrl, imageBase64 } = event

  try {
    console.log('收到OCR请求，imageUrl:', imageUrl)
    console.log('imageBase64是否存在:', !!imageBase64)

    // 准备 OCR 参数
    const params = {
      ImageBase64: imageBase64
    }

    // 如果没有提供 base64，需要先下载图片
    if (!imageBase64 && imageUrl) {
      console.log('开始下载图片:', imageUrl)
      const downloadResult = await cloud.downloadFile({
        fileID: imageUrl
      })
      console.log('图片下载成功，大小:', downloadResult.fileContent.length)
      params.ImageBase64 = downloadResult.fileContent.toString('base64')
    }

    if (!params.ImageBase64) {
      throw new Error('未提供图片数据')
    }

    console.log('准备调用腾讯云 OCR API...')

    // 记录开始时间
    const startTime = Date.now()

    // 调用腾讯云 OCR 通用印刷体识别 API
    const response = await client.GeneralBasicOCR({
      ImageBase64: params.ImageBase64
    })

    const duration = Date.now() - startTime
    console.log(`腾讯云 OCR 识别完成，耗时: ${duration}ms`)

    // 处理识别结果
    const textDetections = response.TextDetections || []

    // 合并所有识别的文本
    const totalText = textDetections
      .map(item => item.DetectedText)
      .join('\n')

    console.log(`识别到 ${textDetections.length} 个文本块，总长度: ${totalText.length}`)

    return {
      success: true,
      data: {
        textDetections: textDetections,
        totalText: totalText,
        textCount: textDetections.length
      }
    }
  } catch (err) {
    console.error('腾讯云 OCR 调用失败:', err.message)
    console.error('错误详情:', JSON.stringify(err))

    return {
      success: false,
      message: 'OCR识别失败: ' + err.message
    }
  }
}

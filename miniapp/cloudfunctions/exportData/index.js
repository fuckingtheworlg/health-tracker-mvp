const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { reportId, format = 'excel' } = event
  const { OPENID } = cloud.getWXContext()

  try {
    // 获取用户
    const userRes = await db.collection('users').where({ openid: OPENID }).get()
    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在' }
    }
    const userId = userRes.data[0]._id

    // 获取报告
    const reportRes = await db.collection('reports').doc(reportId).get()
    if (!reportRes.data) {
      return { success: false, message: '报告不存在' }
    }
    const report = reportRes.data

    // 获取指标
    const indicatorsRes = await db.collection('indicators')
      .where({ report_id: reportId, user_id: userId })
      .orderBy('created_at', 'asc')
      .get()
    const indicators = indicatorsRes.data || []

    if (indicators.length === 0) {
      return { success: false, message: '该报告没有指标数据' }
    }

    // 生成CSV内容（兼容Excel打开）
    let csvContent = '\uFEFF'
    csvContent += '报告名称,' + (report.report_name || '检查报告') + '\n'
    csvContent += '检查日期,' + formatDate(report.report_date) + '\n'
    csvContent += '医院,' + (report.hospital_name || '') + '\n'
    csvContent += '科室,' + (report.department || '') + '\n'
    csvContent += '\n'
    csvContent += '指标编码,指标名称,检测值,单位,参考范围,状态\n'

    for (const ind of indicators) {
      const statusText = ind.status === 'normal' ? '正常' : (ind.status === 'abnormal_high' ? '偏高' : '偏低')
      csvContent += `${ind.indicator_code},${ind.indicator_name},${ind.indicator_value},${ind.unit},${ind.reference_range},${statusText}\n`
    }

    // 上传文件到云存储（用.xls后缀，微信支持打开）
    const fileName = `exports/${userId}/${reportId}_${Date.now()}.xls`
    const uploadRes = await cloud.uploadFile({
      cloudPath: fileName,
      fileContent: Buffer.from(csvContent, 'utf-8')
    })

    // 获取临时下载链接
    const tempUrlRes = await cloud.getTempFileURL({
      fileList: [uploadRes.fileID]
    })

    const fileUrl = tempUrlRes.fileList[0].tempFileURL

    return {
      success: true,
      data: {
        fileUrl: fileUrl,
        fileID: uploadRes.fileID,
        fileName: `检查报告_${formatDate(report.report_date)}.xls`,
        indicatorCount: indicators.length
      }
    }

  } catch (err) {
    console.error('[exportData] 导出失败:', err)
    return { success: false, message: '导出失败: ' + err.message }
  }
}

function formatDate(date) {
  if (!date) return ''
  const d = new Date(date)
  if (isNaN(d.getTime())) return String(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// 云函数：创建报告
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { 
    reportName, 
    reportDate, 
    hospitalName, 
    department, 
    imageUrls 
  } = event
  
  const { OPENID } = cloud.getWXContext()

  try {
    // 1. 获取用户信息
    const userRes = await db.collection('users').where({
      openid: OPENID
    }).get()

    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在' }
    }

    const userId = userRes.data[0]._id

    // 2. 创建报告
    const reportData = {
      user_id: userId,
      report_name: reportName || '检查报告',
      report_date: new Date(reportDate),
      hospital_name: hospitalName || '',
      department: department || '',
      image_urls: imageUrls,
      ocr_status: 'pending',
      ocr_result: null,
      total_items: 0,
      abnormal_items: 0,
      remark: '',
      created_at: new Date(),
      updated_at: new Date()
    }

    const reportRes = await db.collection('reports').add({
      data: reportData
    })

    // 3. 记录操作日志（非阻塞）
    try {
      await db.collection('operation_logs').add({
        data: {
          user_type: 'user',
          user_id: userId,
          action: 'create_report',
          target_type: 'report',
          target_id: reportRes._id,
          detail: { report_name: reportName, image_count: imageUrls.length },
          created_at: new Date()
        }
      })
    } catch (logErr) {
      console.warn('记录日志失败:', logErr.message)
    }

    return {
      success: true,
      data: {
        reportId: reportRes._id,
        message: '报告创建成功'
      }
    }

  } catch (err) {
    console.error('创建报告失败:', err)
    return {
      success: false,
      message: err.message
    }
  }
}

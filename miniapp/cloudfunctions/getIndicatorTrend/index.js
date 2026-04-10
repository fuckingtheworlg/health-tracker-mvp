// 云函数：获取指标趋势数据
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const { indicatorCode, days = 90, reportId } = event
  const { OPENID } = cloud.getWXContext()

  try {
    // 获取用户信息
    const userRes = await db.collection('users').where({ openid: OPENID }).get()
    if (userRes.data.length === 0) {
      return { success: false, message: '用户不存在' }
    }
    const userId = userRes.data[0]._id

    // 构建查询条件
    let where = {
      user_id: userId,
      indicator_code: indicatorCode
    }

    if (days > 0) {
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
      where.created_at = _.gte(startDate)
    }

    if (reportId) {
      where.report_id = reportId
    }

    // 查询指标数据
    const indicatorsRes = await db.collection('indicators')
      .where(where)
      .orderBy('created_at', 'asc')
      .get()

    const data = indicatorsRes.data

    if (data.length === 0) {
      return {
        success: true,
        data: {
          chartData: [],
          historyData: [],
          statistics: { count: 0, avg: '--', max: '--', min: '--' },
          currentValue: null,
          healthAdvice: '暂无数据'
        }
      }
    }

    // 处理图表数据
    const chartData = data.map(item => ({
      date: formatDate(item.created_at),
      value: parseFloat(item.indicator_value) || 0
    }))

    // 处理历史数据
    const historyData = data.map(item => ({
      date: formatDate(item.created_at),
      value: item.indicator_value,
      status: item.status
    })).reverse()

    // 计算统计数据
    const values = data.map(item => parseFloat(item.indicator_value)).filter(v => !isNaN(v))
    const statistics = {
      count: data.length,
      avg: values.length > 0 ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2) : '--',
      max: values.length > 0 ? Math.max(...values).toFixed(2) : '--',
      min: values.length > 0 ? Math.min(...values).toFixed(2) : '--'
    }

    // 当前值
    const currentValue = data[data.length - 1].indicator_value

    // 生成健康建议
    const healthAdvice = generateHealthAdvice(indicatorCode, currentValue, data[data.length - 1].status)

    return {
      success: true,
      data: {
        chartData,
        historyData,
        statistics,
        currentValue,
        healthAdvice
      }
    }

  } catch (err) {
    console.error('获取趋势数据失败:', err)
    return { success: false, message: err.message }
  }
}

function formatDate(date) {
  const d = new Date(date)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

function generateHealthAdvice(code, value, status) {
  if (status === 'normal') {
    return '您的指标在正常范围内，请继续保持良好的生活习惯。'
  }

  const adviceMap = {
    'WBC': status === 'abnormal_high' 
      ? '白细胞偏高，可能存在感染或炎症，建议咨询医生。'
      : '白细胞偏低，免疫力可能下降，建议注意休息和营养。',
    'GLU': status === 'abnormal_high'
      ? '血糖偏高，建议控制饮食，减少糖分摄入，适当运动。'
      : '血糖偏低，建议规律饮食，避免空腹过久。',
    'TC': status === 'abnormal_high'
      ? '胆固醇偏高，建议低脂饮食，增加运动，必要时就医。'
      : '胆固醇偏低，建议均衡饮食。',
    'TG': status === 'abnormal_high'
      ? '甘油三酯偏高，建议控制饮食，减少油脂摄入，增加运动。'
      : '甘油三酯偏低，一般无需担心。',
    'UA': status === 'abnormal_high'
      ? '尿酸偏高，建议多喝水，少吃海鲜和动物内脏，必要时就医。'
      : '尿酸偏低，一般无需担心。'
  }

  return adviceMap[code] || '指标异常，建议咨询医生进行进一步检查。'
}

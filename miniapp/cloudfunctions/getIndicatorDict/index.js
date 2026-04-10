// 云函数：获取指标字典（含同义关键词、参考范围上下限）
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const dictRes = await db.collection('indicator_dict')
      .where({ is_active: 1 })
      .orderBy('sort_order', 'asc')
      .limit(100)
      .get()

    // 统一字段名，确保前端和 OCR 服务都能使用
    const data = dictRes.data.map(item => ({
      _id: item._id,
      code: item.indicator_code || item.code,
      indicator_code: item.indicator_code || item.code,
      name: item.indicator_name || item.name,
      indicator_name: item.indicator_name || item.name,
      category: item.category || '',
      unit: item.unit || '',
      reference_min: item.reference_min,
      reference_max: item.reference_max,
      reference_range: item.reference_range || `${item.reference_min}-${item.reference_max}`,
      synonyms: item.synonyms || [],
      description: item.description || '',
      sort_order: item.sort_order || 0,
      is_active: item.is_active
    }))

    return {
      success: true,
      data: data
    }

  } catch (err) {
    console.error('获取指标字典失败:', err)
    return { success: false, message: err.message }
  }
}

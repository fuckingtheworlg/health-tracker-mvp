// 云函数：初始化报告模板
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const now = new Date()

    // 1. 先创建 report_templates 集合（如果不存在）
    try {
      await db.createCollection('report_templates')
      console.log('创建集合 report_templates 成功')
    } catch (err) {
      if (err.errCode === -502001) {
        console.log('集合 report_templates 已存在')
      } else {
        console.error('创建集合失败:', err)
      }
    }

    // 2. 检查是否已存在模板
    let existingTemplates = { total: 0 }
    try {
      existingTemplates = await db.collection('report_templates').count()
    } catch (err) {
      console.log('检查模板数量失败:', err.message)
    }

    if (existingTemplates.total > 0) {
      return {
        success: false,
        message: '模板已存在，如需重新初始化，请先删除现有模板'
      }
    }

    // 初始化报告模板
    const templates = [
      {
        template_id: 'anhui_provincial_hospital',
        template_name: '安徽省立医院血常规报告',
        hospital_patterns: ['安徽省立医院', '中国科学技术大字附属第-医院', '中国科学技术大学附属第一医院'],
        report_type: '血常规',
        is_active: 1,
        created_at: now,
        updated_at: now
      },
      {
        template_id: 'default_template',
        template_name: '默认通用模板',
        hospital_patterns: [],
        report_type: '通用',
        is_active: 1,
        created_at: now,
        updated_at: now
      }
    ]

    for (const template of templates) {
      await db.collection('report_templates').add({
        data: template
      })
      console.log('添加模板:', template.template_name)
    }

    return {
      success: true,
      message: `报告模板初始化完成，共 ${templates.length} 个模板`,
      data: {
        count: templates.length
      }
    }

  } catch (err) {
    console.error('报告模板初始化失败:', err)
    return {
      success: false,
      message: err.message
    }
  }
}

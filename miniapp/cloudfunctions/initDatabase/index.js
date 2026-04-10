// 云函数：初始化数据库（创建集合 + 初始化指标字典）
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const now = new Date()
    const collections = [
      'users', 'reports', 'indicators', 'orders',
      'membership_plans', 'operation_logs', 'notifications',
      'indicator_dict', 'announcements', 'banners', 'system_configs'
    ]

    let createdCount = 0
    let skippedCount = 0

    for (const name of collections) {
      try {
        await db.createCollection(name)
        console.log(`创建集合 ${name} 成功`)
        createdCount++
      } catch (err) {
        console.log(`集合 ${name} 已存在或创建失败:`, err.errCode)
        skippedCount++
      }
    }

    // 初始化指标字典
    const existingDict = await db.collection('indicator_dict').count()
    if (existingDict.total < 5) {
      const indicators = [
        // ===== 血常规 =====
        { indicator_code: 'WBC', indicator_name: '白细胞计数', category: '血常规', unit: '×10^9/L', reference_min: 3.5, reference_max: 9.5, synonyms: ['白细胞', 'WBC', '白细胞计数', '白细胞数', 'White Blood Cell'], description: '白细胞总数', sort_order: 1 },
        { indicator_code: 'RBC', indicator_name: '红细胞计数', category: '血常规', unit: '×10^12/L', reference_min: 4.3, reference_max: 5.8, synonyms: ['红细胞', 'RBC', '红细胞计数', '红细胞数', 'Red Blood Cell'], description: '红细胞总数', sort_order: 2 },
        { indicator_code: 'HGB', indicator_name: '血红蛋白', category: '血常规', unit: 'g/L', reference_min: 130, reference_max: 175, synonyms: ['血红蛋白', 'HGB', 'Hb', '血红蛋白浓度', '血色素', 'Hemoglobin'], description: '血红蛋白浓度', sort_order: 3 },
        { indicator_code: 'PLT', indicator_name: '血小板计数', category: '血常规', unit: '×10^9/L', reference_min: 125, reference_max: 350, synonyms: ['血小板', 'PLT', '血小板计数', '血小板数', 'Platelet'], description: '血小板总数', sort_order: 4 },
        { indicator_code: 'HCT', indicator_name: '红细胞压积', category: '血常规', unit: '%', reference_min: 40, reference_max: 50, synonyms: ['红细胞压积', 'HCT', '红细胞比容', '血细胞比容'], description: '红细胞压积', sort_order: 5 },
        { indicator_code: 'MCV', indicator_name: '平均红细胞体积', category: '血常规', unit: 'fL', reference_min: 82, reference_max: 100, synonyms: ['平均红细胞体积', 'MCV'], description: '平均红细胞体积', sort_order: 6 },
        { indicator_code: 'NEUT', indicator_name: '中性粒细胞百分比', category: '血常规', unit: '%', reference_min: 40, reference_max: 75, synonyms: ['中性粒细胞', 'NEUT', 'NEUT%', '中性粒细胞百分比', '嗜中性粒细胞'], description: '中性粒细胞百分比', sort_order: 7 },
        { indicator_code: 'LYMPH', indicator_name: '淋巴细胞百分比', category: '血常规', unit: '%', reference_min: 20, reference_max: 50, synonyms: ['淋巴细胞', 'LYMPH', 'LYMPH%', '淋巴细胞百分比'], description: '淋巴细胞百分比', sort_order: 8 },

        // ===== 肝功能 =====
        { indicator_code: 'ALT', indicator_name: '丙氨酸氨基转移酶', category: '肝功能', unit: 'U/L', reference_min: 9, reference_max: 50, synonyms: ['谷丙转氨酶', 'ALT', '丙氨酸氨基转移酶', 'GPT', 'SGPT'], description: '肝功能指标', sort_order: 20 },
        { indicator_code: 'AST', indicator_name: '天冬氨酸氨基转移酶', category: '肝功能', unit: 'U/L', reference_min: 15, reference_max: 40, synonyms: ['谷草转氨酶', 'AST', '天冬氨酸氨基转移酶', 'GOT', 'SGOT'], description: '肝功能指标', sort_order: 21 },
        { indicator_code: 'ALP', indicator_name: '碱性磷酸酶', category: '肝功能', unit: 'U/L', reference_min: 45, reference_max: 125, synonyms: ['碱性磷酸酶', 'ALP', 'AKP'], description: '肝胆指标', sort_order: 22 },
        { indicator_code: 'GGT', indicator_name: 'γ-谷氨酰转肽酶', category: '肝功能', unit: 'U/L', reference_min: 10, reference_max: 60, synonyms: ['谷氨酰转肽酶', 'GGT', 'γ-GT', 'γ-谷氨酰转肽酶', 'r-谷氨酰转肽酶'], description: '肝功能指标', sort_order: 23 },
        { indicator_code: 'TBIL', indicator_name: '总胆红素', category: '肝功能', unit: 'umol/L', reference_min: 0, reference_max: 23, synonyms: ['总胆红素', 'TBIL', 'T-BIL', '胆红素'], description: '黄疸相关', sort_order: 24 },
        { indicator_code: 'DBIL', indicator_name: '直接胆红素', category: '肝功能', unit: 'umol/L', reference_min: 0, reference_max: 5.1, synonyms: ['直接胆红素', 'DBIL', 'D-BIL', '结合胆红素'], description: '黄疸相关', sort_order: 25 },
        { indicator_code: 'IBIL', indicator_name: '间接胆红素', category: '肝功能', unit: 'umol/L', reference_min: 0, reference_max: 13.66, synonyms: ['间接胆红素', 'IBIL', 'I-BIL', '非结合胆红素'], description: '黄疸相关', sort_order: 26 },
        { indicator_code: 'TP', indicator_name: '总蛋白', category: '肝功能', unit: 'g/L', reference_min: 65, reference_max: 85, synonyms: ['总蛋白', 'TP', 'Total Protein'], description: '总蛋白', sort_order: 27 },
        { indicator_code: 'ALB', indicator_name: '白蛋白', category: '肝功能', unit: 'g/L', reference_min: 40, reference_max: 55, synonyms: ['白蛋白', 'ALB', 'Albumin'], description: '白蛋白', sort_order: 28 },
        { indicator_code: 'GLO', indicator_name: '球蛋白', category: '肝功能', unit: 'g/L', reference_min: 20, reference_max: 35, synonyms: ['球蛋白', 'GLO', 'Globulin'], description: '球蛋白', sort_order: 29 },
        { indicator_code: 'AG', indicator_name: '白/球比值', category: '肝功能', unit: '', reference_min: 1.2, reference_max: 2.4, synonyms: ['白/球比值', 'A/G', '白球比', '白球比值'], description: '白球比值', sort_order: 30 },
        { indicator_code: 'PAB', indicator_name: '前白蛋白', category: '肝功能', unit: 'mg/L', reference_min: 200, reference_max: 430, synonyms: ['前白蛋白', 'PAB', 'Prealbumin'], description: '前白蛋白', sort_order: 31 },

        // ===== 肾功能 =====
        { indicator_code: 'CREA', indicator_name: '肌酐', category: '肾功能', unit: 'umol/L', reference_min: 57, reference_max: 97, synonyms: ['肌酐', 'CREA', 'Cr', '血肌酐', 'Creatinine'], description: '肾功能指标', sort_order: 40 },
        { indicator_code: 'UREA', indicator_name: '尿素', category: '肾功能', unit: 'mmol/L', reference_min: 3.1, reference_max: 8.0, synonyms: ['尿素', 'UREA', '尿素氮', 'BUN', 'Blood Urea'], description: '肾功能指标', sort_order: 41 },
        { indicator_code: 'UA', indicator_name: '尿酸', category: '肾功能', unit: 'umol/L', reference_min: 208, reference_max: 428, synonyms: ['尿酸', 'UA', 'Uric Acid'], description: '尿酸', sort_order: 42 },
        { indicator_code: 'CO2', indicator_name: '二氧化碳', category: '肾功能', unit: 'mmol/L', reference_min: 22, reference_max: 29, synonyms: ['二氧化碳', 'CO2', '二氧化碳结合力', 'TCO2'], description: '酸碱平衡', sort_order: 43 },

        // ===== 血糖 =====
        { indicator_code: 'GLU', indicator_name: '葡萄糖', category: '血糖', unit: 'mmol/L', reference_min: 3.9, reference_max: 6.1, synonyms: ['血糖', 'GLU', '空腹血糖', '葡萄糖', 'Glucose', 'FPG', 'FBG'], description: '空腹血糖', sort_order: 50 },
        { indicator_code: 'HbA1c', indicator_name: '糖化血红蛋白', category: '血糖', unit: '%', reference_min: 4.0, reference_max: 6.0, synonyms: ['糖化血红蛋白', 'HbA1c', '糖化', 'GHb'], description: '糖尿病长期监控', sort_order: 51 },

        // ===== 血脂 =====
        { indicator_code: 'TC', indicator_name: '总胆固醇', category: '血脂', unit: 'mmol/L', reference_min: 3.0, reference_max: 5.7, synonyms: ['总胆固醇', 'TC', '胆固醇', 'Total Cholesterol', 'CHOL', 'CHO'], description: '总胆固醇', sort_order: 60 },
        { indicator_code: 'TG', indicator_name: '甘油三酯', category: '血脂', unit: 'mmol/L', reference_min: 0.4, reference_max: 1.7, synonyms: ['甘油三酯', 'TG', '三酰甘油', 'Triglyceride'], description: '甘油三酯', sort_order: 61 },
        { indicator_code: 'HDL', indicator_name: '高密度脂蛋白', category: '血脂', unit: 'mmol/L', reference_min: 1.0, reference_max: 1.6, synonyms: ['高密度脂蛋白', 'HDL', 'HDL-C'], description: '高密度脂蛋白胆固醇', sort_order: 62 },
        { indicator_code: 'LDL', indicator_name: '低密度脂蛋白', category: '血脂', unit: 'mmol/L', reference_min: 0.0, reference_max: 3.4, synonyms: ['低密度脂蛋白', 'LDL', 'LDL-C'], description: '低密度脂蛋白胆固醇', sort_order: 63 },

        // ===== 甲功 =====
        { indicator_code: 'TSH', indicator_name: '促甲状腺激素', category: '甲功', unit: 'mIU/L', reference_min: 0.27, reference_max: 4.2, synonyms: ['促甲状腺激素', 'TSH'], description: '甲状腺功能', sort_order: 70 },
        { indicator_code: 'FT3', indicator_name: '游离三碘甲状腺原氨酸', category: '甲功', unit: 'pmol/L', reference_min: 3.1, reference_max: 6.8, synonyms: ['游离T3', 'FT3', 'Free T3'], description: '甲状腺功能', sort_order: 71 },
        { indicator_code: 'FT4', indicator_name: '游离甲状腺素', category: '甲功', unit: 'pmol/L', reference_min: 12.0, reference_max: 22.0, synonyms: ['游离T4', 'FT4', 'Free T4'], description: '甲状腺功能', sort_order: 72 },
      ]

      for (const ind of indicators) {
        await db.collection('indicator_dict').add({
          data: {
            ...ind,
            is_active: 1,
            created_at: now,
            updated_at: now
          }
        })
      }
      console.log(`指标字典初始化完成: ${indicators.length} 个指标`)
    }

    // 初始化会员套餐
    const existingPlans = await db.collection('membership_plans').count()
    if (existingPlans.total === 0) {
      await db.collection('membership_plans').add({
        data: { plan_name: '月度会员', plan_type: 'monthly', price: 9.90, original_price: 19.90, duration_days: 30, features: '["无限次OCR识别","数据导出","图表分析"]', is_active: 1, sort_order: 1, created_at: now, updated_at: now }
      })
      await db.collection('membership_plans').add({
        data: { plan_name: '年度会员', plan_type: 'yearly', price: 99.00, original_price: 199.00, duration_days: 365, features: '["无限次OCR识别","数据导出","图表分析","优先客服支持"]', is_active: 1, sort_order: 2, created_at: now, updated_at: now }
      })
      console.log('会员套餐初始化完成')
    }

    return {
      success: true,
      message: `初始化完成：创建 ${createdCount} 个集合，跳过 ${skippedCount} 个`
    }

  } catch (err) {
    console.error('初始化失败:', err)
    return { success: false, message: err.message }
  }
}

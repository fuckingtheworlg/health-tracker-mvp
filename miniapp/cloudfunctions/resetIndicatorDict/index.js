// 云函数：清空并重新初始化指标字典
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const now = new Date()

    // 删除所有指标字典数据
    const allDict = await db.collection('indicator_dict').get()
    console.log('找到', allDict.data.length, '条指标字典数据')

    for (const item of allDict.data) {
      await db.collection('indicator_dict').doc(item._id).remove()
      console.log('删除指标:', item.code)
    }

    // 重新初始化指标字典
    const indicators = [
      {
        code: 'WBC',
        name: '白细胞计数',
        synonyms: ['白细胞', 'WBC计数', '白细胞总数', 'WBC'],
        unit: '×10^9/L',
        referenceMin: 3.5,
        referenceMax: 9.5,
        category: '血常规'
      },
      {
        code: 'RBC',
        name: '红细胞计数',
        synonyms: ['红细胞', 'RBC计数', '红细胞总数', 'RBC'],
        unit: '×10^12/L',
        referenceMin: 4.3,
        referenceMax: 5.8,
        category: '血常规'
      },
      {
        code: 'HGB',
        name: '血红蛋白',
        synonyms: ['血红蛋白', 'HGB', '血色素', '血红蛋白量'],
        unit: 'g/L',
        referenceMin: 130,
        referenceMax: 175,
        category: '血常规'
      },
      {
        code: 'PLT',
        name: '血小板计数',
        synonyms: ['血小板', 'PLT计数', '血小板总数', 'PLT'],
        unit: '×10^9/L',
        referenceMin: 125,
        referenceMax: 350,
        category: '血常规'
      },
      {
        code: 'MCV',
        name: '平均红细胞体积',
        synonyms: ['MCV', '平均红细胞体积'],
        unit: 'fL',
        referenceMin: 82,
        referenceMax: 100,
        category: '血常规'
      },
      {
        code: 'MPV',
        name: '平均血小板体积',
        synonyms: ['MPV', '平均血小板体积'],
        unit: 'fL',
        referenceMin: 9.4,
        referenceMax: 12.5,
        category: '血常规'
      },
      {
        code: 'PCT',
        name: '血小板比积',
        synonyms: ['PCT', '血小板比积'],
        unit: '%',
        referenceMin: 0.108,
        referenceMax: 0.272,
        category: '血常规'
      },
      {
        code: 'PDW',
        name: '血小板体积分布宽度',
        synonyms: ['PDW', '血小板体积分布宽度'],
        unit: 'fL',
        referenceMin: 15,
        referenceMax: 17,
        category: '血常规'
      },
      {
        code: 'RDW_SD',
        name: '红细胞体积分布宽度-SD',
        synonyms: ['RDW-SD', '红细胞体积分布宽度-SD'],
        unit: 'fL',
        referenceMin: 39,
        referenceMax: 46,
        category: '血常规'
      },
      {
        code: 'P_LCR',
        name: '大血小板比率',
        synonyms: ['P_LCR', '大血小板比率'],
        unit: '%',
        referenceMin: 30.90,
        referenceMax: 40.75,
        category: '血常规'
      },
      {
        code: 'NEUT_PERCENT',
        name: '中性粒细胞百分比',
        synonyms: ['NEUT%', '中性粒细胞百分比'],
        unit: '%',
        referenceMin: 50,
        referenceMax: 70,
        category: '血常规'
      },
      {
        code: 'LYMPH_PERCENT',
        name: '淋巴细胞百分比',
        synonyms: ['LYMPH%', '淋巴细胞百分比', '林巴细胞百分比'],
        unit: '%',
        referenceMin: 20,
        referenceMax: 50,
        category: '血常规'
      },
      {
        code: 'MONO_PERCENT',
        name: '单核细胞百分比',
        synonyms: ['MONO%', '单核细胞百分比'],
        unit: '%',
        referenceMin: 3,
        referenceMax: 10,
        category: '血常规'
      },
      {
        code: 'EOS_PERCENT',
        name: '嗜酸性细胞百分比',
        synonyms: ['EOS%', '嗜酸性细胞百分比'],
        unit: '%',
        referenceMin: 0.4,
        referenceMax: 8,
        category: '血常规'
      },
      {
        code: 'BASO_PERCENT',
        name: '嗜碱性细胞百分比',
        synonyms: ['BASO%', '嗜碱性细胞百分比'],
        unit: '%',
        referenceMin: 0,
        referenceMax: 2,
        category: '血常规'
      },
      {
        code: 'CRP',
        name: '常规CRP',
        synonyms: ['CRP', '常规CRP'],
        unit: 'mg/L',
        referenceMin: 0,
        referenceMax: 5,
        category: '血常规'
      }
    ]

    for (const indicator of indicators) {
      await db.collection('indicator_dict').add({
        data: {
          ...indicator,
          created_at: now,
          updated_at: now
        }
      })
      console.log('添加指标:', indicator.code)
    }

    return {
      success: true,
      message: `指标字典重新初始化完成，共 ${indicators.length} 个指标`
    }

  } catch (err) {
    console.error('指标字典初始化失败:', err)
    return {
      success: false,
      message: err.message
    }
  }
}

<template>
  <div class="indicators">
    <!-- 搜索栏 -->
    <el-card class="filter-card">
      <el-row :gutter="20">
        <el-col :span="6">
          <el-input v-model="search.keyword" placeholder="搜索指标名称/编码" clearable @clear="fetchList" @keyup.enter.native="fetchList">
            <i slot="prefix" class="el-icon-search"></i>
          </el-input>
        </el-col>
        <el-col :span="4">
          <el-select v-model="search.category" placeholder="分类筛选" clearable @change="fetchList">
            <el-option label="全部" value="" />
            <el-option label="血常规" value="血常规" />
            <el-option label="生化" value="生化" />
            <el-option label="甲功" value="甲功" />
            <el-option label="尿常规" value="尿常规" />
          </el-select>
        </el-col>
        <el-col :span="14" style="text-align: right">
          <el-button type="primary" icon="el-icon-plus" @click="handleAdd">新增指标</el-button>
          <el-button type="success" icon="el-icon-upload2" @click="showImportDialog = true">批量导入</el-button>
          <el-button icon="el-icon-download" @click="handleExport">批量导出</el-button>
        </el-col>
      </el-row>
    </el-card>

    <!-- 指标列表 -->
    <el-card>
      <el-table :data="filteredData" border stripe style="width: 100%" v-loading="loading">
        <el-table-column prop="indicator_code" label="指标编码" width="120" />
        <el-table-column prop="indicator_name" label="指标名称" width="160" />
        <el-table-column prop="category" label="分类" width="100">
          <template slot-scope="scope">
            <el-tag size="small" :type="getCategoryType(scope.row.category)">{{ scope.row.category }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="unit" label="单位" width="100" />
        <el-table-column label="参考范围" width="120">
          <template slot-scope="scope">
            {{ scope.row.reference_min }}-{{ scope.row.reference_max }}
          </template>
        </el-table-column>
        <el-table-column label="同义关键词（适配不同医院报告）" min-width="300">
          <template slot-scope="scope">
            <el-tag v-for="(kw, idx) in (scope.row.synonyms || [])" :key="idx" size="mini" style="margin: 2px" closable @close="removeSynonym(scope.row, idx)">
              {{ kw }}
            </el-tag>
            <el-button size="mini" type="text" icon="el-icon-plus" @click="addSynonymInline(scope.row)">添加</el-button>
          </template>
        </el-table-column>
        <el-table-column prop="is_active" label="状态" width="80" align="center">
          <template slot-scope="scope">
            <el-switch v-model="scope.row.is_active" :active-value="1" :inactive-value="0" @change="toggleStatus(scope.row)" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center">
          <template slot-scope="scope">
            <el-button size="mini" type="primary" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button size="mini" type="danger" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination style="margin-top: 20px; text-align: right" :current-page="pagination.page" :page-size="pagination.size" :total="pagination.total" layout="total, prev, pager, next" @current-change="handlePageChange" />
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <el-dialog :title="dialogTitle" :visible.sync="showDialog" width="620px" @close="resetForm">
      <el-form :model="form" :rules="rules" ref="indicatorForm" label-width="130px">
        <el-form-item label="指标编码" prop="indicator_code">
          <el-input v-model="form.indicator_code" placeholder="如 WBC、GLU" :disabled="isEdit" />
        </el-form-item>
        <el-form-item label="指标名称" prop="indicator_name">
          <el-input v-model="form.indicator_name" placeholder="如 白细胞计数" />
        </el-form-item>
        <el-form-item label="分类" prop="category">
          <el-select v-model="form.category" placeholder="选择分类">
            <el-option label="血常规" value="血常规" />
            <el-option label="生化" value="生化" />
            <el-option label="甲功" value="甲功" />
            <el-option label="尿常规" value="尿常规" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>
        <el-form-item label="单位">
          <el-input v-model="form.unit" placeholder="如 mmol/L" />
        </el-form-item>
        <el-form-item label="参考范围下限" prop="reference_min">
          <el-input-number v-model="form.reference_min" :precision="2" :step="0.1" />
        </el-form-item>
        <el-form-item label="参考范围上限" prop="reference_max">
          <el-input-number v-model="form.reference_max" :precision="2" :step="0.1" />
        </el-form-item>
        <el-form-item label="同义关键词">
          <div class="synonym-area">
            <el-tag v-for="(kw, idx) in form.synonyms" :key="idx" closable style="margin: 2px 4px" @close="form.synonyms.splice(idx, 1)">
              {{ kw }}
            </el-tag>
            <el-input v-if="synonymInputVisible" ref="synonymInput" v-model="synonymInputValue" size="mini" style="width: 140px; margin: 2px" placeholder="输入后回车" @keyup.enter.native="confirmSynonym" @blur="confirmSynonym" />
            <el-button v-else size="mini" @click="showSynonymInput">+ 添加关键词</el-button>
          </div>
          <div class="synonym-tip">适配不同医院报告中同一指标的不同命名，如"白细胞计数""白细胞""WBC"均对应同一指标</div>
        </el-form-item>
        <el-form-item label="指标说明">
          <el-input v-model="form.description" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button @click="showDialog = false">取消</el-button>
        <el-button type="primary" @click="submitForm">确定</el-button>
      </span>
    </el-dialog>

    <!-- 批量导入弹窗 -->
    <el-dialog title="批量导入指标关键词" :visible.sync="showImportDialog" width="550px">
      <el-alert title="每行格式：指标编码,同义词1,同义词2,...  导入后会追加到已有关键词中" type="info" show-icon :closable="false" style="margin-bottom: 20px" />
      <el-input v-model="importText" type="textarea" :rows="10" placeholder='示例：&#10;WBC,白细胞,白细胞数,White Blood Cell&#10;RBC,红细胞,红细胞数,Red Blood Cell&#10;HGB,Hb,血红蛋白浓度,Hemoglobin' />
      <span slot="footer">
        <el-button @click="showImportDialog = false">取消</el-button>
        <el-button type="primary" @click="handleImport">导入</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: 'Indicators',
  data() {
    return {
      loading: false,
      search: { keyword: '', category: '' },
      indicatorList: [
        { id: 1, indicator_code: 'WBC', indicator_name: '白细胞计数', category: '血常规', unit: '10^9/L', reference_min: 4.0, reference_max: 10.0, synonyms: ['白细胞', 'WBC', '白细胞数', 'White Blood Cell'], description: '白细胞总数', is_active: 1 },
        { id: 2, indicator_code: 'RBC', indicator_name: '红细胞计数', category: '血常规', unit: '10^12/L', reference_min: 3.5, reference_max: 5.5, synonyms: ['红细胞', 'RBC', '红细胞数', 'Red Blood Cell'], description: '红细胞总数', is_active: 1 },
        { id: 3, indicator_code: 'HGB', indicator_name: '血红蛋白', category: '血常规', unit: 'g/L', reference_min: 110, reference_max: 160, synonyms: ['血红蛋白', 'HGB', 'Hb', '血红蛋白浓度', 'Hemoglobin'], description: '血红蛋白浓度', is_active: 1 },
        { id: 4, indicator_code: 'PLT', indicator_name: '血小板计数', category: '血常规', unit: '10^9/L', reference_min: 100, reference_max: 300, synonyms: ['血小板', 'PLT', '血小板数', 'Platelet'], description: '血小板总数', is_active: 1 },
        { id: 5, indicator_code: 'GLU', indicator_name: '血糖', category: '生化', unit: 'mmol/L', reference_min: 3.9, reference_max: 6.1, synonyms: ['血糖', 'GLU', '空腹血糖', '葡萄糖', 'Glucose', 'FPG', 'FBG'], description: '空腹血糖', is_active: 1 },
        { id: 6, indicator_code: 'TC', indicator_name: '总胆固醇', category: '生化', unit: 'mmol/L', reference_min: 3.0, reference_max: 5.7, synonyms: ['总胆固醇', 'TC', '胆固醇', 'Total Cholesterol', 'CHOL'], description: '总胆固醇', is_active: 1 },
        { id: 7, indicator_code: 'TG', indicator_name: '甘油三酯', category: '生化', unit: 'mmol/L', reference_min: 0.4, reference_max: 1.7, synonyms: ['甘油三酯', 'TG', '三酰甘油', 'Triglyceride'], description: '甘油三酯', is_active: 1 },
        { id: 8, indicator_code: 'ALT', indicator_name: '谷丙转氨酶', category: '生化', unit: 'U/L', reference_min: 0, reference_max: 40, synonyms: ['谷丙转氨酶', 'ALT', '丙氨酸氨基转移酶', 'GPT'], description: '肝功能指标', is_active: 1 },
        { id: 9, indicator_code: 'AST', indicator_name: '谷草转氨酶', category: '生化', unit: 'U/L', reference_min: 0, reference_max: 40, synonyms: ['谷草转氨酶', 'AST', '天冬氨酸氨基转移酶', 'GOT'], description: '肝功能指标', is_active: 1 },
        { id: 10, indicator_code: 'CREA', indicator_name: '肌酐', category: '生化', unit: 'μmol/L', reference_min: 44, reference_max: 133, synonyms: ['肌酐', 'CREA', 'Cr', '血肌酐', 'Creatinine'], description: '肾功能指标', is_active: 1 },
        { id: 11, indicator_code: 'UA', indicator_name: '尿酸', category: '生化', unit: 'μmol/L', reference_min: 208, reference_max: 428, synonyms: ['尿酸', 'UA', 'Uric Acid'], description: '尿酸', is_active: 1 },
        { id: 12, indicator_code: 'TSH', indicator_name: '促甲状腺激素', category: '甲功', unit: 'mIU/L', reference_min: 0.27, reference_max: 4.2, synonyms: ['促甲状腺激素', 'TSH', 'Thyroid Stimulating Hormone'], description: '甲状腺功能', is_active: 1 }
      ],
      pagination: { page: 1, size: 20, total: 12 },
      showDialog: false,
      showImportDialog: false,
      isEdit: false,
      form: {
        indicator_code: '',
        indicator_name: '',
        category: '',
        unit: '',
        reference_min: 0,
        reference_max: 0,
        synonyms: [],
        description: '',
        is_active: 1
      },
      rules: {
        indicator_code: [{ required: true, message: '请输入指标编码', trigger: 'blur' }],
        indicator_name: [{ required: true, message: '请输入指标名称', trigger: 'blur' }],
        category: [{ required: true, message: '请选择分类', trigger: 'change' }]
      },
      synonymInputVisible: false,
      synonymInputValue: '',
      importText: ''
    }
  },
  computed: {
    dialogTitle() {
      return this.isEdit ? '编辑指标' : '新增指标'
    },
    filteredData() {
      let data = this.indicatorList
      if (this.search.keyword) {
        const kw = this.search.keyword.toLowerCase()
        data = data.filter(item =>
          item.indicator_code.toLowerCase().includes(kw) ||
          item.indicator_name.toLowerCase().includes(kw) ||
          (item.synonyms || []).some(s => s.toLowerCase().includes(kw))
        )
      }
      if (this.search.category) {
        data = data.filter(item => item.category === this.search.category)
      }
      this.pagination.total = data.length
      return data
    }
  },
  methods: {
    fetchList() {
      // 实际对接后端API时替换
    },
    getCategoryType(cat) {
      const map = { '血常规': '', '生化': 'success', '甲功': 'warning', '尿常规': 'info' }
      return map[cat] || 'info'
    },
    handleAdd() {
      this.isEdit = false
      this.form = { indicator_code: '', indicator_name: '', category: '', unit: '', reference_min: 0, reference_max: 0, synonyms: [], description: '', is_active: 1 }
      this.showDialog = true
    },
    handleEdit(row) {
      this.isEdit = true
      this.form = { ...row, synonyms: [...(row.synonyms || [])] }
      this._editingCode = row.indicator_code
      this.showDialog = true
    },
    handleDelete(row) {
      this.$confirm(`确认删除指标「${row.indicator_name}」（编码: ${row.indicator_code}）？删除后将影响 OCR 识别匹配。`, '提示', { type: 'warning' }).then(() => {
        this.indicatorList = this.indicatorList.filter(item => item.indicator_code !== row.indicator_code)
        this.$message.success('删除成功')
      })
    },
    toggleStatus(row) {
      this.$message.success(`指标「${row.indicator_name}」已${row.is_active ? '启用' : '禁用'}`)
    },
    showSynonymInput() {
      this.synonymInputVisible = true
      this.$nextTick(() => { this.$refs.synonymInput && this.$refs.synonymInput.focus() })
    },
    confirmSynonym() {
      if (this.synonymInputValue.trim()) {
        if (!this.form.synonyms.includes(this.synonymInputValue.trim())) {
          this.form.synonyms.push(this.synonymInputValue.trim())
        }
      }
      this.synonymInputVisible = false
      this.synonymInputValue = ''
    },
    addSynonymInline(row) {
      this.$prompt('请输入同义关键词（适配不同医院的指标命名）', '添加关键词', {
        confirmButtonText: '添加',
        cancelButtonText: '取消'
      }).then(({ value }) => {
        if (value && value.trim()) {
          if (!row.synonyms) row.synonyms = []
          if (!row.synonyms.includes(value.trim())) {
            row.synonyms.push(value.trim())
            this.$message.success(`已添加关键词「${value.trim()}」，配置后实时同步至小程序前端`)
          } else {
            this.$message.warning('该关键词已存在')
          }
        }
      })
    },
    removeSynonym(row, idx) {
      row.synonyms.splice(idx, 1)
      this.$message.success('已移除关键词')
    },
    submitForm() {
      this.$refs.indicatorForm.validate(valid => {
        if (!valid) return
        if (this.isEdit) {
          const idx = this.indicatorList.findIndex(item => item.indicator_code === this._editingCode)
          if (idx >= 0) this.$set(this.indicatorList, idx, { ...this.form })
          this.$message.success('更新成功，指标配置已同步至 OCR 服务')
        } else {
          const duplicate = this.indicatorList.find(item => item.indicator_code === this.form.indicator_code)
          if (duplicate) {
            this.$message.error(`指标编码「${this.form.indicator_code}」已存在，不允许重复添加`)
            return
          }
          const nameDup = this.indicatorList.find(item => item.indicator_name === this.form.indicator_name)
          if (nameDup) {
            this.$message.error(`指标名称「${this.form.indicator_name}」已存在（编码: ${nameDup.indicator_code}），不允许同名指标`)
            return
          }
          this.form.id = Date.now()
          this.indicatorList.push({ ...this.form })
          this.$message.success('新增成功，指标配置已同步至 OCR 服务')
        }
        this.showDialog = false
      })
    },
    resetForm() {
      this.synonymInputVisible = false
      this.synonymInputValue = ''
    },
    handleImport() {
      if (!this.importText.trim()) {
        this.$message.warning('请输入导入内容')
        return
      }
      const lines = this.importText.trim().split('\n')
      let successCount = 0
      let failCount = 0
      for (const line of lines) {
        const parts = line.split(',').map(s => s.trim()).filter(s => s)
        if (parts.length < 2) { failCount++; continue }
        const code = parts[0]
        const keywords = parts.slice(1)
        const existing = this.indicatorList.find(item => item.indicator_code === code)
        if (existing) {
          const newKws = keywords.filter(kw => !(existing.synonyms || []).includes(kw))
          existing.synonyms = [...(existing.synonyms || []), ...newKws]
          successCount++
        } else {
          failCount++
        }
      }
      this.$message.success(`导入完成：成功 ${successCount} 项${failCount > 0 ? `，跳过 ${failCount} 项（编码不存在）` : ''}`)
      this.showImportDialog = false
      this.importText = ''
    },
    handleExport() {
      let csv = '指标编码,指标名称,分类,单位,参考下限,参考上限,同义关键词\n'
      for (const item of this.indicatorList) {
        csv += `${item.indicator_code},${item.indicator_name},${item.category},${item.unit},${item.reference_min},${item.reference_max},"${(item.synonyms || []).join(',')}"\n`
      }
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = '指标字典_含同义关键词.csv'
      link.click()
      this.$message.success('导出成功')
    },
    handlePageChange(page) {
      this.pagination.page = page
    }
  }
}
</script>

<style scoped>
.filter-card { margin-bottom: 20px; }
.synonym-area { display: flex; flex-wrap: wrap; align-items: center; min-height: 32px; }
.synonym-tip { font-size: 12px; color: #909399; margin-top: 4px; line-height: 1.5; }
</style>

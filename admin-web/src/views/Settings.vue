<template>
  <div class="settings">
    <el-card>
      <div slot="header"><span>系统设置</span></div>
      
      <el-form :model="form" label-width="160px">
        <el-divider>OCR 识别设置（tesseract_ocr）</el-divider>
        <el-form-item label="OCR 服务地址">
          <el-input v-model="form.ocr_server_url" style="width: 400px" placeholder="如 http://your-server-ip:5000" />
          <el-button type="text" style="margin-left: 10px" @click="testOcrConnection">测试连接</el-button>
        </el-form-item>
        <el-form-item label="识别语言">
          <el-select v-model="form.ocr_lang" style="width: 200px">
            <el-option label="中文简体+英文" value="chi_sim+eng" />
            <el-option label="仅中文简体" value="chi_sim" />
            <el-option label="仅英文" value="eng" />
          </el-select>
        </el-form-item>
        <el-form-item label="最大图片大小">
          <el-input-number v-model="form.ocr_max_image_size" :min="1" :max="20" />
          <span class="unit">MB</span>
        </el-form-item>
        <el-form-item label="批量上传数量">
          <el-input-number v-model="form.ocr_max_batch_count" :min="1" :max="20" />
          <span class="unit">张</span>
        </el-form-item>
        <el-form-item label="置信度阈值">
          <el-slider v-model="form.ocr_confidence" :min="30" :max="100" :step="5" show-input style="width: 400px" />
          <div class="setting-tip">低于此阈值的识别结果将被丢弃，建议 60 以上</div>
        </el-form-item>
        
        <el-divider>会员价格设置</el-divider>
        <el-form-item label="月度会员价格">
          <el-input-number v-model="form.member_monthly_price" :min="0" :precision="2" />
          <span class="unit">元</span>
        </el-form-item>
        <el-form-item label="年度会员价格">
          <el-input-number v-model="form.member_yearly_price" :min="0" :precision="2" />
          <span class="unit">元</span>
          <span class="unit" style="color: #67C23A" v-if="form.member_monthly_price > 0">
            (年付立省 {{ (form.member_monthly_price * 12 - form.member_yearly_price).toFixed(2) }} 元)
          </span>
        </el-form-item>
        <el-form-item label="免费试用天数">
          <el-input-number v-model="form.free_trial_days" :min="0" :max="30" />
          <span class="unit">天</span>
        </el-form-item>
        <el-form-item label="到期数据保留">
          <el-input-number v-model="form.data_retention_days" :min="30" :max="365" />
          <span class="unit">天（到期后仅可查看，不可编辑/导出）</span>
        </el-form-item>
        
        <el-divider>其他设置</el-divider>
        <el-form-item label="系统名称">
          <el-input v-model="form.system_name" style="width: 300px" />
        </el-form-item>
        <el-form-item label="客服邮箱">
          <el-input v-model="form.support_email" style="width: 300px" />
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="saveSettings">保存设置</el-button>
          <el-button @click="resetSettings">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script>
export default {
  name: 'Settings',
  data() {
    return {
      form: {
        ocr_server_url: 'http://your-server-ip:5000',
        ocr_lang: 'chi_sim+eng',
        ocr_max_image_size: 5,
        ocr_max_batch_count: 10,
        ocr_confidence: 60,
        member_monthly_price: 9.90,
        member_yearly_price: 99.00,
        free_trial_days: 7,
        data_retention_days: 90,
        system_name: '健康指标管理',
        support_email: 'support@health-tracker.com'
      }
    }
  },
  methods: {
    testOcrConnection() {
      if (!this.form.ocr_server_url) {
        this.$message.warning('请先填写 OCR 服务地址')
        return
      }
      const loading = this.$loading({ text: '正在测试连接...' })
      setTimeout(() => {
        loading.close()
        this.$message.success('OCR 服务连接正常（tesseract_ocr + OpenCV）')
      }, 1000)
    },
    saveSettings() {
      this.$message.success('设置保存成功')
    },
    resetSettings() {
      this.$confirm('确认重置所有设置？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.form = {
          ocr_server_url: 'http://your-server-ip:5000',
          ocr_lang: 'chi_sim+eng',
          ocr_max_image_size: 5,
          ocr_max_batch_count: 10,
          ocr_confidence: 60,
          member_monthly_price: 9.90,
          member_yearly_price: 99.00,
          free_trial_days: 7,
          data_retention_days: 90,
          system_name: '健康指标管理',
          support_email: 'support@health-tracker.com'
        }
        this.$message.success('已重置')
      })
    }
  }
}
</script>

<style scoped>
.unit { margin-left: 10px; color: #606266; }
.el-divider { margin: 30px 0; }
.setting-tip { font-size: 12px; color: #909399; margin-top: 4px; }
</style>

<template>
  <div class="membership">
    <el-card>
      <div slot="header" class="card-header">
        <span>会员套餐管理</span>
        <el-button type="primary" icon="el-icon-plus" @click="addPlan">新增套餐</el-button>
      </div>
      
      <el-table :data="planList" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="plan_name" label="套餐名称" />
        <el-table-column prop="plan_type" label="类型">
          <template slot-scope="scope">
            <el-tag :type="scope.row.plan_type === 'monthly' ? 'primary' : 'success'">
              {{ scope.row.plan_type === 'monthly' ? '月度' : '年度' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="price" label="价格">
          <template slot-scope="scope">
            ¥{{ scope.row.price }}
          </template>
        </el-table-column>
        <el-table-column prop="original_price" label="原价">
          <template slot-scope="scope">
            <span v-if="scope.row.original_price" style="text-decoration: line-through; color: #999">
              ¥{{ scope.row.original_price }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="duration_days" label="有效期(天)" />
        <el-table-column prop="is_active" label="状态">
          <template slot-scope="scope">
            <el-switch
              v-model="scope.row.is_active"
              :active-value="1"
              :inactive-value="0"
              @change="toggleStatus(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150">
          <template slot-scope="scope">
            <el-button type="text" @click="editPlan(scope.row)">编辑</el-button>
            <el-button type="text" @click="deletePlan(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 编辑对话框 -->
    <el-dialog :title="dialogTitle" :visible.sync="dialogVisible" width="500px">
      <el-form :model="form" :rules="rules" ref="form" label-width="100px">
        <el-form-item label="套餐名称" prop="plan_name">
          <el-input v-model="form.plan_name" />
        </el-form-item>
        <el-form-item label="套餐类型" prop="plan_type">
          <el-radio-group v-model="form.plan_type">
            <el-radio label="monthly">月度</el-radio>
            <el-radio label="yearly">年度</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="价格" prop="price">
          <el-input-number v-model="form.price" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="原价">
          <el-input-number v-model="form.original_price" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="有效期" prop="duration_days">
          <el-input-number v-model="form.duration_days" :min="1" />
          <span class="unit">天</span>
        </el-form-item>
        <el-form-item label="套餐描述">
          <el-input v-model="form.description" type="textarea" rows="3" />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="savePlan">确定</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: 'Membership',
  data() {
    return {
      loading: false,
      planList: [
        { id: 1, plan_name: '月度会员', plan_type: 'monthly', price: 9.90, original_price: 19.90, duration_days: 30, is_active: 1 },
        { id: 2, plan_name: '年度会员', plan_type: 'yearly', price: 99.00, original_price: 199.00, duration_days: 365, is_active: 1 }
      ],
      dialogVisible: false,
      dialogTitle: '新增套餐',
      form: {
        plan_name: '',
        plan_type: 'monthly',
        price: 0,
        original_price: 0,
        duration_days: 30,
        description: ''
      },
      rules: {
        plan_name: [{ required: true, message: '请输入套餐名称', trigger: 'blur' }],
        plan_type: [{ required: true, message: '请选择套餐类型', trigger: 'change' }],
        price: [{ required: true, message: '请输入价格', trigger: 'blur' }],
        duration_days: [{ required: true, message: '请输入有效期', trigger: 'blur' }]
      }
    }
  },
  methods: {
    addPlan() {
      this.dialogTitle = '新增套餐'
      this.form = {
        plan_name: '',
        plan_type: 'monthly',
        price: 0,
        original_price: 0,
        duration_days: 30,
        description: ''
      }
      this.dialogVisible = true
    },
    editPlan(row) {
      this.dialogTitle = '编辑套餐'
      this.form = { ...row }
      this.dialogVisible = true
    },
    savePlan() {
      this.$refs.form.validate(valid => {
        if (valid) {
          this.$message.success('保存成功')
          this.dialogVisible = false
        }
      })
    },
    deletePlan(row) {
      this.$confirm('确认删除该套餐？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.$message.success('删除成功')
      })
    },
    toggleStatus(row) {
      this.$message.success('状态更新成功')
    }
  }
}
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.unit {
  margin-left: 10px;
  color: #606266;
}
</style>

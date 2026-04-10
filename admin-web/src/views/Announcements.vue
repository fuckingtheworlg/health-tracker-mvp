<template>
  <div class="announcements">
    <el-card>
      <div slot="header" class="card-header">
        <span>公告管理</span>
        <el-button type="primary" icon="el-icon-plus" @click="addAnnouncement">发布公告</el-button>
      </div>
      
      <el-table :data="announcementList" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="title" label="标题" />
        <el-table-column prop="type" label="类型" width="100">
          <template slot-scope="scope">
            <el-tag :type="getTypeType(scope.row.type)">
              {{ getTypeText(scope.row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="is_top" label="置顶" width="80">
          <template slot-scope="scope">
            <el-tag v-if="scope.row.is_top" type="danger">是</el-tag>
            <span v-else>否</span>
          </template>
        </el-table-column>
        <el-table-column prop="view_count" label="浏览量" width="100" />
        <el-table-column prop="created_at" label="发布时间" />
        <el-table-column label="操作" width="150">
          <template slot-scope="scope">
            <el-button type="text" @click="editAnnouncement(scope.row)">编辑</el-button>
            <el-button type="text" @click="deleteAnnouncement(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 编辑对话框 -->
    <el-dialog :title="dialogTitle" :visible.sync="dialogVisible" width="600px">
      <el-form :model="form" :rules="rules" ref="form" label-width="100px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" />
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-radio-group v-model="form.type">
            <el-radio label="system">系统</el-radio>
            <el-radio label="activity">活动</el-radio>
            <el-radio label="update">更新</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="内容" prop="content">
          <el-input v-model="form.content" type="textarea" rows="6" />
        </el-form-item>
        <el-form-item label="置顶">
          <el-switch v-model="form.is_top" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveAnnouncement">确定</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: 'Announcements',
  data() {
    return {
      loading: false,
      announcementList: [
        { id: 1, title: '系统维护通知', type: 'system', is_top: 1, view_count: 1256, created_at: '2026-03-07 10:00:00' },
        { id: 2, title: '新功能上线：趋势分析', type: 'update', is_top: 0, view_count: 892, created_at: '2026-03-06 15:30:00' }
      ],
      dialogVisible: false,
      dialogTitle: '发布公告',
      form: {
        title: '',
        type: 'system',
        content: '',
        is_top: 0
      },
      rules: {
        title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
        type: [{ required: true, message: '请选择类型', trigger: 'change' }],
        content: [{ required: true, message: '请输入内容', trigger: 'blur' }]
      }
    }
  },
  methods: {
    getTypeType(type) {
      const map = { system: 'info', activity: 'warning', update: 'success' }
      return map[type] || 'info'
    },
    getTypeText(type) {
      const map = { system: '系统', activity: '活动', update: '更新' }
      return map[type] || type
    },
    addAnnouncement() {
      this.dialogTitle = '发布公告'
      this.form = { title: '', type: 'system', content: '', is_top: 0 }
      this.dialogVisible = true
    },
    editAnnouncement(row) {
      this.dialogTitle = '编辑公告'
      this.form = { ...row }
      this.dialogVisible = true
    },
    saveAnnouncement() {
      this.$refs.form.validate(valid => {
        if (valid) {
          this.$message.success('保存成功')
          this.dialogVisible = false
        }
      })
    },
    deleteAnnouncement(row) {
      this.$confirm('确认删除该公告？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.$message.success('删除成功')
      })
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
</style>

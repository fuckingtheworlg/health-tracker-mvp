<template>
  <div class="banners">
    <el-card>
      <div slot="header" class="card-header">
        <span>轮播图管理</span>
        <el-button type="primary" icon="el-icon-plus" @click="addBanner">添加轮播图</el-button>
      </div>
      
      <el-table :data="bannerList" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="图片" width="150">
          <template slot-scope="scope">
            <el-image 
              :src="scope.row.image_url" 
              style="width: 120px; height: 60px"
              fit="cover"
            />
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" />
        <el-table-column prop="type" label="位置" width="100">
          <template slot-scope="scope">
            <el-tag>{{ scope.row.type === 'home' ? '首页' : '会员页' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sort_order" label="排序" width="80" />
        <el-table-column prop="is_active" label="状态" width="80">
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
            <el-button type="text" @click="editBanner(scope.row)">编辑</el-button>
            <el-button type="text" @click="deleteBanner(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 编辑对话框 -->
    <el-dialog :title="dialogTitle" :visible.sync="dialogVisible" width="500px">
      <el-form :model="form" :rules="rules" ref="form" label-width="100px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" />
        </el-form-item>
        <el-form-item label="图片" prop="image_url">
          <el-input v-model="form.image_url" placeholder="图片URL" />
        </el-form-item>
        <el-form-item label="链接">
          <el-input v-model="form.link_url" placeholder="点击跳转链接" />
        </el-form-item>
        <el-form-item label="位置" prop="type">
          <el-radio-group v-model="form.type">
            <el-radio label="home">首页</el-radio>
            <el-radio label="member">会员页</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort_order" :min="0" />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveBanner">确定</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: 'Banners',
  data() {
    return {
      loading: false,
      bannerList: [
        { id: 1, title: '首页Banner1', image_url: 'https://via.placeholder.com/300x150', link_url: '', type: 'home', sort_order: 1, is_active: 1 },
        { id: 2, title: '首页Banner2', image_url: 'https://via.placeholder.com/300x150', link_url: '', type: 'home', sort_order: 2, is_active: 1 }
      ],
      dialogVisible: false,
      dialogTitle: '添加轮播图',
      form: {
        title: '',
        image_url: '',
        link_url: '',
        type: 'home',
        sort_order: 0
      },
      rules: {
        title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
        image_url: [{ required: true, message: '请输入图片URL', trigger: 'blur' }],
        type: [{ required: true, message: '请选择位置', trigger: 'change' }]
      }
    }
  },
  methods: {
    addBanner() {
      this.dialogTitle = '添加轮播图'
      this.form = { title: '', image_url: '', link_url: '', type: 'home', sort_order: 0 }
      this.dialogVisible = true
    },
    editBanner(row) {
      this.dialogTitle = '编辑轮播图'
      this.form = { ...row }
      this.dialogVisible = true
    },
    saveBanner() {
      this.$refs.form.validate(valid => {
        if (valid) {
          this.$message.success('保存成功')
          this.dialogVisible = false
        }
      })
    },
    deleteBanner(row) {
      this.$confirm('确认删除该轮播图？', '提示', {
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
</style>

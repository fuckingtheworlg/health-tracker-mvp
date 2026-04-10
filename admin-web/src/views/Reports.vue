<template>
  <div class="reports">
    <el-card>
      <div slot="header" class="card-header">
        <span>报告管理</span>
        <div>
          <el-select v-model="filterStatus" placeholder="状态筛选" style="width: 120px; margin-right: 10px">
            <el-option label="全部" value="" />
            <el-option label="待识别" value="pending" />
            <el-option label="已完成" value="completed" />
          </el-select>
          <el-input
            v-model="searchKeyword"
            placeholder="搜索报告"
            prefix-icon="el-icon-search"
            style="width: 200px"
          />
        </div>
      </div>
      
      <el-table :data="reportList" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="report_name" label="报告名称" />
        <el-table-column prop="hospital_name" label="医院" />
        <el-table-column prop="ocr_status" label="状态">
          <template slot-scope="scope">
            <el-tag :type="getStatusType(scope.row.ocr_status)">
              {{ getStatusText(scope.row.ocr_status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="total_items" label="指标数" width="100" />
        <el-table-column prop="abnormal_items" label="异常数" width="100">
          <template slot-scope="scope">
            <span :class="scope.row.abnormal_items > 0 ? 'text-danger' : ''">
              {{ scope.row.abnormal_items }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" />
        <el-table-column label="操作" width="150">
          <template slot-scope="scope">
            <el-button type="text" @click="viewDetail(scope.row)">查看</el-button>
            <el-button type="text" @click="deleteReport(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <el-pagination
        class="pagination"
        @current-change="handlePageChange"
        :current-page="currentPage"
        :page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next"
      />
    </el-card>
  </div>
</template>

<script>
export default {
  name: 'Reports',
  data() {
    return {
      loading: false,
      filterStatus: '',
      searchKeyword: '',
      currentPage: 1,
      pageSize: 10,
      total: 100,
      reportList: [
        { id: 1, report_name: '血常规检查', hospital_name: '人民医院', ocr_status: 'completed', total_items: 15, abnormal_items: 2, created_at: '2026-03-07' },
        { id: 2, report_name: '生化全套', hospital_name: '中心医院', ocr_status: 'pending', total_items: 0, abnormal_items: 0, created_at: '2026-03-06' }
      ]
    }
  },
  methods: {
    getStatusType(status) {
      const map = { pending: 'warning', processing: 'info', completed: 'success', failed: 'danger' }
      return map[status] || 'info'
    },
    getStatusText(status) {
      const map = { pending: '待识别', processing: '识别中', completed: '已完成', failed: '失败' }
      return map[status] || status
    },
    handlePageChange(page) {
      this.currentPage = page
    },
    viewDetail(row) {
      this.$message.info('查看报告: ' + row.report_name)
    },
    deleteReport(row) {
      this.$confirm('确认删除该报告？', '提示', {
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

.text-danger {
  color: #f56c6c;
  font-weight: bold;
}

.pagination {
  margin-top: 20px;
  text-align: right;
}
</style>

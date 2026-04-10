<template>
  <div class="users">
    <el-card>
      <div slot="header" class="card-header">
        <span>用户管理</span>
        <el-input
          v-model="searchKeyword"
          placeholder="搜索用户"
          prefix-icon="el-icon-search"
          style="width: 200px"
          @keyup.enter.native="handleSearch"
        />
      </div>
      
      <el-table :data="userList" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="nickname" label="昵称" />
        <el-table-column prop="openid" label="OpenID" show-overflow-tooltip />
        <el-table-column prop="member_type" label="会员类型">
          <template slot-scope="scope">
            <el-tag :type="getMemberTypeType(scope.row.member_type)">
              {{ getMemberTypeText(scope.row.member_type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="注册时间" />
        <el-table-column label="操作" width="150">
          <template slot-scope="scope">
            <el-button type="text" @click="viewDetail(scope.row)">查看</el-button>
            <el-button type="text" @click="editUser(scope.row)">编辑</el-button>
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
  name: 'Users',
  data() {
    return {
      loading: false,
      searchKeyword: '',
      currentPage: 1,
      pageSize: 10,
      total: 100,
      userList: [
        { id: 1, nickname: '用户1234', openid: 'o123456789', member_type: 'free', created_at: '2026-03-07' },
        { id: 2, nickname: '用户5678', openid: 'o987654321', member_type: 'monthly', created_at: '2026-03-06' },
        { id: 3, nickname: '用户9012', openid: 'o456789123', member_type: 'yearly', created_at: '2026-03-05' }
      ]
    }
  },
  methods: {
    getMemberTypeType(type) {
      const map = { free: 'info', monthly: 'warning', yearly: 'success' }
      return map[type] || 'info'
    },
    getMemberTypeText(type) {
      const map = { free: '免费', monthly: '月度', yearly: '年度' }
      return map[type] || '免费'
    },
    handleSearch() {
      this.$message.info('搜索: ' + this.searchKeyword)
    },
    handlePageChange(page) {
      this.currentPage = page
    },
    viewDetail(row) {
      this.$message.info('查看用户: ' + row.nickname)
    },
    editUser(row) {
      this.$message.info('编辑用户: ' + row.nickname)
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

.pagination {
  margin-top: 20px;
  text-align: right;
}
</style>

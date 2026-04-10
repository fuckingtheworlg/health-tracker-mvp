<template>
  <div class="orders">
    <el-card>
      <div slot="header" class="card-header">
        <span>订单管理</span>
        <div>
          <el-select v-model="filterStatus" placeholder="状态筛选" style="width: 120px; margin-right: 10px">
            <el-option label="全部" value="" />
            <el-option label="待支付" value="pending" />
            <el-option label="已支付" value="paid" />
            <el-option label="已取消" value="cancelled" />
          </el-select>
          <el-input
            v-model="searchKeyword"
            placeholder="搜索订单号"
            prefix-icon="el-icon-search"
            style="width: 200px"
          />
        </div>
      </div>
      
      <el-table :data="orderList" v-loading="loading">
        <el-table-column prop="order_no" label="订单号" />
        <el-table-column prop="user_id" label="用户ID" width="100" />
        <el-table-column prop="plan_name" label="套餐" />
        <el-table-column prop="amount" label="金额">
          <template slot-scope="scope">
            ¥{{ scope.row.amount }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态">
          <template slot-scope="scope">
            <el-tag :type="getStatusType(scope.row.status)">
              {{ getStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="pay_method" label="支付方式" />
        <el-table-column prop="created_at" label="创建时间" />
        <el-table-column label="操作" width="120">
          <template slot-scope="scope">
            <el-button type="text" @click="viewDetail(scope.row)">查看</el-button>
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
  name: 'Orders',
  data() {
    return {
      loading: false,
      filterStatus: '',
      searchKeyword: '',
      currentPage: 1,
      pageSize: 10,
      total: 100,
      orderList: [
        { order_no: 'HT202603070001', user_id: 1, plan_name: '年度会员', amount: 99.00, status: 'paid', pay_method: '微信支付', created_at: '2026-03-07 10:30:00' },
        { order_no: 'HT202603070002', user_id: 2, plan_name: '月度会员', amount: 9.90, status: 'pending', pay_method: '', created_at: '2026-03-07 09:15:00' }
      ]
    }
  },
  methods: {
    getStatusType(status) {
      const map = { pending: 'warning', paid: 'success', cancelled: 'info', refunded: 'danger' }
      return map[status] || 'info'
    },
    getStatusText(status) {
      const map = { pending: '待支付', paid: '已支付', cancelled: '已取消', refunded: '已退款' }
      return map[status] || status
    },
    handlePageChange(page) {
      this.currentPage = page
    },
    viewDetail(row) {
      this.$message.info('查看订单: ' + row.order_no)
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

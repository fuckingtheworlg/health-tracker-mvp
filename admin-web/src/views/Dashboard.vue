<template>
  <div class="dashboard">
    <!-- 统计卡片 -->
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-icon user-icon">
            <i class="el-icon-user"></i>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.userCount }}</div>
            <div class="stat-label">总用户数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-icon report-icon">
            <i class="el-icon-document"></i>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.reportCount }}</div>
            <div class="stat-label">报告总数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-icon order-icon">
            <i class="el-icon-s-order"></i>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.orderCount }}</div>
            <div class="stat-label">订单总数</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-icon revenue-icon">
            <i class="el-icon-money"></i>
          </div>
          <div class="stat-info">
            <div class="stat-value">¥{{ stats.revenue }}</div>
            <div class="stat-label">总收入</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" class="chart-row">
      <el-col :span="12">
        <el-card>
          <div slot="header">用户增长趋势</div>
          <div ref="userChart" class="chart-container"></div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <div slot="header">收入统计</div>
          <div ref="revenueChart" class="chart-container"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- OCR 识别成功率 + 不同医院报告识别率统计 -->
    <el-row :gutter="20" class="chart-row">
      <el-col :span="12">
        <el-card>
          <div slot="header">OCR 识别成功率统计</div>
          <div ref="ocrChart" class="chart-container"></div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <div slot="header">不同医院报告识别成功率</div>
          <el-table :data="hospitalOcrStats" size="small">
            <el-table-column prop="hospital_name" label="医院名称" />
            <el-table-column prop="total_reports" label="报告总数" width="100" align="center" />
            <el-table-column prop="success_count" label="识别成功" width="100" align="center" />
            <el-table-column label="成功率" width="120" align="center">
              <template slot-scope="scope">
                <el-progress :percentage="scope.row.success_rate" :color="scope.row.success_rate >= 80 ? '#67C23A' : scope.row.success_rate >= 60 ? '#E6A23C' : '#F56C6C'" :stroke-width="14" :text-inside="true" />
              </template>
            </el-table-column>
            <el-table-column label="建议" width="150">
              <template slot-scope="scope">
                <el-tag v-if="scope.row.success_rate < 60" type="danger" size="mini">需补充关键词</el-tag>
                <el-tag v-else-if="scope.row.success_rate < 80" type="warning" size="mini">建议优化</el-tag>
                <el-tag v-else type="success" size="mini">适配良好</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <!-- 最近数据 -->
    <el-row :gutter="20" class="data-row">
      <el-col :span="12">
        <el-card>
          <div slot="header">最近注册用户</div>
          <el-table :data="recentUsers" size="small">
            <el-table-column prop="nickname" label="用户" />
            <el-table-column prop="member_type" label="会员类型">
              <template slot-scope="scope">
                <el-tag :type="scope.row.member_type === 'free' ? 'info' : 'success'">
                  {{ scope.row.member_type === 'free' ? '免费' : '会员' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="注册时间" />
          </el-table>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <div slot="header">最近订单</div>
          <el-table :data="recentOrders" size="small">
            <el-table-column prop="order_no" label="订单号" />
            <el-table-column prop="amount" label="金额">
              <template slot-scope="scope">
                ¥{{ scope.row.amount }}
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态">
              <template slot-scope="scope">
                <el-tag :type="scope.row.status === 'paid' ? 'success' : 'warning'">
                  {{ scope.row.status === 'paid' ? '已支付' : '待支付' }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script>
export default {
  name: 'Dashboard',
  data() {
    return {
      stats: {
        userCount: 1285,
        reportCount: 3420,
        orderCount: 568,
        revenue: '12,580.00'
      },
      hospitalOcrStats: [
        { hospital_name: '安徽省立医院', total_reports: 320, success_count: 296, success_rate: 93 },
        { hospital_name: '合肥市第一人民医院', total_reports: 185, success_count: 162, success_rate: 88 },
        { hospital_name: '安医大附属医院', total_reports: 142, success_count: 118, success_rate: 83 },
        { hospital_name: '芜湖市第一人民医院', total_reports: 88, success_count: 61, success_rate: 69 },
        { hospital_name: '蚌埠医学院附属医院', total_reports: 56, success_count: 30, success_rate: 54 }
      ],
      recentUsers: [
        { nickname: '用户1234', member_type: 'free', created_at: '2026-03-07 10:30' },
        { nickname: '用户5678', member_type: 'monthly', created_at: '2026-03-07 09:15' },
        { nickname: '用户9012', member_type: 'yearly', created_at: '2026-03-06 18:20' }
      ],
      recentOrders: [
        { order_no: 'HT202603070001', amount: 99.00, status: 'paid' },
        { order_no: 'HT202603070002', amount: 9.90, status: 'pending' },
        { order_no: 'HT202603060003', amount: 99.00, status: 'paid' }
      ]
    }
  },
  mounted() {
    this.initCharts()
  },
  methods: {
    initCharts() {
      this.initUserChart()
      this.initRevenueChart()
      this.initOcrChart()
    },
    initUserChart() {
      const chart = this.$echarts.init(this.$refs.userChart)
      const option = {
        xAxis: {
          type: 'category',
          data: ['1月', '2月', '3月', '4月', '5月', '6月']
        },
        yAxis: { type: 'value' },
        series: [{
          data: [120, 200, 150, 80, 70, 110],
          type: 'line',
          smooth: true,
          areaStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(64,158,255,0.3)' },
                { offset: 1, color: 'rgba(64,158,255,0.05)' }
              ]
            }
          }
        }]
      }
      chart.setOption(option)
    },
    initRevenueChart() {
      const chart = this.$echarts.init(this.$refs.revenueChart)
      const option = {
        xAxis: {
          type: 'category',
          data: ['1月', '2月', '3月', '4月', '5月', '6月']
        },
        yAxis: { type: 'value' },
        series: [{
          data: [1200, 2000, 1500, 800, 700, 1100],
          type: 'bar',
          itemStyle: { color: '#67c23a' }
        }]
      }
      chart.setOption(option)
    },
    initOcrChart() {
      const chart = this.$echarts.init(this.$refs.ocrChart)
      const option = {
        tooltip: { trigger: 'axis' },
        legend: { data: ['识别总数', '成功数', '失败数'] },
        xAxis: {
          type: 'category',
          data: ['1月', '2月', '3月', '4月', '5月', '6月']
        },
        yAxis: { type: 'value' },
        series: [
          { name: '识别总数', data: [580, 620, 710, 680, 750, 820], type: 'line', smooth: true, lineStyle: { color: '#409EFF' }, itemStyle: { color: '#409EFF' } },
          { name: '成功数', data: [510, 558, 645, 619, 690, 762], type: 'line', smooth: true, lineStyle: { color: '#67C23A' }, itemStyle: { color: '#67C23A' } },
          { name: '失败数', data: [70, 62, 65, 61, 60, 58], type: 'line', smooth: true, lineStyle: { color: '#F56C6C' }, itemStyle: { color: '#F56C6C' } }
        ]
      }
      chart.setOption(option)
    }
  }
}
</script>

<style scoped>
.stat-card {
  display: flex;
  align-items: center;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  margin-right: 15px;
}

.user-icon { background: #e6f7ff; color: #1890ff; }
.report-icon { background: #f6ffed; color: #52c41a; }
.order-icon { background: #fff7e6; color: #fa8c16; }
.revenue-icon { background: #fff1f0; color: #f5222d; }

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 5px;
}

.chart-row, .data-row {
  margin-top: 20px;
}

.chart-container {
  height: 300px;
}
</style>

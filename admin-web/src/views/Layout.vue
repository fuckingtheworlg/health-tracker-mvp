<template>
  <el-container class="layout-container">
    <el-aside :width="sidebarWidth" class="sidebar">
      <div class="logo">
        <span v-if="!isCollapsed">健康指标管理</span>
        <span v-else>健</span>
      </div>
      <el-menu
        :default-active="$route.path"
        :collapse="isCollapsed"
        :collapse-transition="false"
        router
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
      >
        <el-menu-item v-for="item in menuItems" :key="item.path" :index="item.path">
          <i :class="item.icon"></i>
          <span slot="title">{{ item.title }}</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    
    <el-container>
      <el-header class="header">
        <div class="header-left">
          <i
            :class="isCollapsed ? 'el-icon-s-unfold' : 'el-icon-s-fold'"
            class="collapse-btn"
            @click="toggleSidebar"
          />
          <breadcrumb />
        </div>
        <div class="header-right">
          <el-dropdown @command="handleCommand">
            <span class="user-info">
              {{ userInfo.nickname }}
              <i class="el-icon-arrow-down"></i>
            </span>
            <el-dropdown-menu slot="dropdown">
              <el-dropdown-item command="profile">个人中心</el-dropdown-item>
              <el-dropdown-item command="settings">系统设置</el-dropdown-item>
              <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </el-dropdown>
        </div>
      </el-header>
      
      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script>
import { mapState } from 'vuex'

export default {
  name: 'Layout',
  data() {
    return {
      menuItems: [
        { path: '/dashboard', title: '数据概览', icon: 'el-icon-s-data' },
        { path: '/users', title: '用户管理', icon: 'el-icon-user' },
        { path: '/reports', title: '报告管理', icon: 'el-icon-document' },
        { path: '/indicators', title: '指标字典', icon: 'el-icon-first-aid-kit' },
        { path: '/membership', title: '会员套餐', icon: 'el-icon-medal' },
        { path: '/orders', title: '订单管理', icon: 'el-icon-s-order' },
        { path: '/announcements', title: '公告管理', icon: 'el-icon-bell' },
        { path: '/banners', title: '轮播图管理', icon: 'el-icon-picture' },
        { path: '/settings', title: '系统设置', icon: 'el-icon-setting' }
      ]
    }
  },
  computed: {
    ...mapState(['userInfo', 'sidebarCollapsed']),
    isCollapsed() {
      return this.sidebarCollapsed
    },
    sidebarWidth() {
      return this.isCollapsed ? '64px' : '210px'
    }
  },
  methods: {
    toggleSidebar() {
      this.$store.commit('TOGGLE_SIDEBAR')
    },
    handleCommand(command) {
      switch (command) {
        case 'logout':
          this.$confirm('确认退出登录？', '提示', {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }).then(() => {
            this.$store.dispatch('logout')
            this.$router.push('/login')
            this.$message.success('已退出登录')
          })
          break
        case 'profile':
          this.$message.info('个人中心功能开发中')
          break
        case 'settings':
          this.$router.push('/settings')
          break
      }
    }
  }
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
}

.sidebar {
  background-color: #304156;
  transition: width 0.3s;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 18px;
  font-weight: bold;
  border-bottom: 1px solid #1f2d3d;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0,21,41,.08);
}

.header-left {
  display: flex;
  align-items: center;
}

.collapse-btn {
  font-size: 20px;
  cursor: pointer;
  margin-right: 15px;
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  cursor: pointer;
  color: #606266;
}

.main-content {
  background: #f0f2f5;
  padding: 20px;
  overflow-y: auto;
}
</style>

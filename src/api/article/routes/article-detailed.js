'use strict';

/**
 * 路由层 - 详细示例
 * 作用：定义 URL 路径，指定由哪个控制器方法处理
 */

const { createCoreRouter } = require('@strapi/strapi').factories;

// 1. 默认路由（自动生成）
const defaultRouter = createCoreRouter('api::article.article');

// 2. 自定义路由配置
const customRoutes = {
  routes: [
    {
      method: 'GET',                           // HTTP 方法
      path: '/articles/popular',               // URL 路径
      handler: 'article.findPopular',          // 指向控制器的方法
      config: {
        auth: false,                          // 不需要认证
        description: '获取热门文章',
        tags: ['Article']
      }
    },
    {
      method: 'GET',
      path: '/articles/search',
      handler: 'article.search',              // 控制器方法名
      config: {
        auth: false,
        description: '搜索文章'
      }
    },
    {
      method: 'GET', 
      path: '/articles/slug/:slug',           // 带参数的路径
      handler: 'article.findBySlug',          // 对应控制器方法
      config: {
        auth: false
      }
    },
    {
      method: 'POST',
      path: '/articles/:id/increment-views', 
      handler: 'article.incrementViews',      // 自定义方法
      config: {
        auth: false
      }
    }
  ]
};

// 3. 合并默认路由和自定义路由
module.exports = {
  routes: [
    ...defaultRouter.routes,    // 包含默认的 CRUD 路由
    ...customRoutes.routes      // 包含自定义路由
  ]
};

/**
 * 默认路由自动映射：
 * GET    /api/articles     → controller.find()
 * GET    /api/articles/:id → controller.findOne()  
 * POST   /api/articles     → controller.create()
 * PUT    /api/articles/:id → controller.update()
 * DELETE /api/articles/:id → controller.delete()
 */
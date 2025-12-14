'use strict';

/**
 * 控制器层 - 详细示例
 * 作用：接收路由传来的请求，调用服务层方法，返回响应
 */

const { createCoreController } = require('@strapi/strapi').factories;

module.exports = createCoreController('api::article.article', ({ strapi }) => ({

  // ========== 路由 → 控制器 的连接示例 ==========
  
  // 1. 路由: GET /api/articles/popular → 控制器: findPopular
  async findPopular(ctx) {
    console.log('🎯 控制器接收到路由请求: GET /api/articles/popular');
    
    // 从查询参数获取数据
    const { limit = 10 } = ctx.query;
    
    // ========== 控制器 → 服务层 的连接 ==========
    try {
      // 方式1: 调用自定义服务方法
      console.log('📞 控制器调用服务层方法: getPopularArticles');
      const articles = await strapi.service('api::article.article').getPopularArticles(limit);
      
      // 数据处理和响应
      const sanitizedArticles = await this.sanitizeOutput(articles, ctx);
      console.log('✅ 控制器返回处理后的数据');
      
      return this.transformResponse(sanitizedArticles);
    } catch (error) {
      console.log('❌ 控制器捕获错误:', error.message);
      return ctx.internalServerError('获取热门文章失败');
    }
  },

  // 2. 路由: GET /api/articles/search → 控制器: search  
  async search(ctx) {
    console.log('🎯 控制器接收到路由请求: GET /api/articles/search');
    
    const { q: query } = ctx.query;
    
    // 参数验证（控制器层职责）
    if (!query || query.trim().length < 2) {
      console.log('❌ 控制器验证失败: 搜索关键词太短');
      return ctx.badRequest('搜索关键词至少需要2个字符');
    }
    
    try {
      // ========== 调用服务层 ==========
      console.log('📞 控制器调用服务层方法: searchArticles');
      const results = await strapi.service('api::article.article').searchArticles(query);
      
      const sanitizedResults = await this.sanitizeOutput(results, ctx);
      console.log('✅ 控制器返回搜索结果');
      
      return this.transformResponse(sanitizedResults);
    } catch (error) {
      return ctx.internalServerError('搜索失败');
    }
  },

  // 3. 路由: GET /api/articles/slug/:slug → 控制器: findBySlug
  async findBySlug(ctx) {
    console.log('🎯 控制器接收到路由请求: GET /api/articles/slug/:slug');
    
    const { slug } = ctx.params;  // 从路由参数获取 slug
    
    try {
      // ========== 调用服务层 ==========
      console.log('📞 控制器调用服务层方法: findBySlug');
      const article = await strapi.service('api::article.article').findBySlug(slug);
      
      if (!article) {
        console.log('❌ 服务层返回空结果');
        return ctx.notFound('文章不存在');
      }
      
      const sanitizedArticle = await this.sanitizeOutput(article, ctx);
      console.log('✅ 控制器返回文章数据');
      
      return this.transformResponse(sanitizedArticle);
    } catch (error) {
      return ctx.internalServerError('获取文章失败');
    }
  },

  // 4. 路由: POST /api/articles/:id/increment-views → 控制器: incrementViews
  async incrementViews(ctx) {
    console.log('🎯 控制器接收到路由请求: POST /api/articles/:id/increment-views');
    
    const { id } = ctx.params;
    
    try {
      // ========== 调用服务层 ==========
      console.log('📞 控制器调用服务层方法: incrementViewCount');
      const updatedArticle = await strapi.service('api::article.article').incrementViewCount(id);
      
      console.log('✅ 控制器返回更新后的浏览量');
      return { 
        message: '浏览量更新成功',
        viewCount: updatedArticle.view_count 
      };
    } catch (error) {
      return ctx.internalServerError('更新浏览量失败');
    }
  },

  // ========== 重写默认方法，展示连接过程 ==========
  
  // 5. 路由: GET /api/articles → 控制器: find (重写默认方法)
  async find(ctx) {
    console.log('🎯 控制器接收到默认路由请求: GET /api/articles');
    
    // 获取查询参数
    const { page = 1, pageSize = 10, featured } = ctx.query;
    
    try {
      // ========== 调用服务层 ==========
      console.log('📞 控制器调用服务层方法: findArticlesWithFilters');
      const result = await strapi.service('api::article.article').findArticlesWithFilters({
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        featured: featured === 'true'
      });
      
      const sanitizedResult = await this.sanitizeOutput(result, ctx);
      console.log('✅ 控制器返回文章列表');
      
      return this.transformResponse(sanitizedResult);
    } catch (error) {
      return ctx.internalServerError('获取文章列表失败');
    }
  },

  // 6. 路由: POST /api/articles → 控制器: create (重写默认方法)
  async create(ctx) {
    console.log('🎯 控制器接收到默认路由请求: POST /api/articles');
    
    const { data } = ctx.request.body;
    
    // 数据验证（控制器层职责）
    if (!data.title || !data.content) {
      console.log('❌ 控制器验证失败: 缺少必填字段');
      return ctx.badRequest('标题和内容不能为空');
    }
    
    try {
      // 数据预处理（控制器层职责）
      const processedData = {
        ...data,
        author: ctx.state.user?.username || 'anonymous',
        excerpt: this.generateExcerpt(data.content)
      };
      
      // ========== 调用服务层 ==========
      console.log('📞 控制器调用服务层方法: createArticle');
      const newArticle = await strapi.service('api::article.article').createArticle(processedData);
      
      const sanitizedArticle = await this.sanitizeOutput(newArticle, ctx);
      console.log('✅ 控制器返回新创建的文章');
      
      return this.transformResponse(sanitizedArticle);
    } catch (error) {
      return ctx.internalServerError('创建文章失败');
    }
  },

  // ========== 辅助方法 ==========
  
  generateExcerpt(content, maxLength = 200) {
    if (!content) return '';
    const plainText = content.replace(/<[^>]*>/g, '');
    return plainText.length <= maxLength 
      ? plainText 
      : plainText.substring(0, maxLength).trim() + '...';
  }

}));

/**
 * 连接流程总结:
 * 
 * 1. 路由层接收 HTTP 请求
 *    GET /api/articles/popular
 *    ↓
 * 2. 路由配置指定处理器
 *    handler: 'article.findPopular'
 *    ↓  
 * 3. Strapi 调用控制器方法
 *    controller.findPopular(ctx)
 *    ↓
 * 4. 控制器调用服务层方法  
 *    strapi.service('api::article.article').getPopularArticles()
 *    ↓
 * 5. 服务层执行数据库操作
 *    strapi.entityService.findMany()
 *    ↓
 * 6. 数据返回给控制器
 *    ↓
 * 7. 控制器处理和返回响应
 *    return this.transformResponse(data)
 */
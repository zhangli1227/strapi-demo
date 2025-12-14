'use strict';

/**
 * article controller - 完整示例
 * 控制器负责处理HTTP请求，调用服务层，返回响应
 */

const { createCoreController } = require('@strapi/strapi').factories;

module.exports = createCoreController('api::article.article', ({ strapi }) => ({
  
  // 1. 重写默认的 find 方法 - 获取文章列表
  async find(ctx) {
    // 调用父类的 find 方法，获取默认行为
    const { data, meta } = await super.find(ctx);
    
    // 可以在这里添加自定义逻辑
    console.log(`获取了 ${data.length} 篇文章`);
    
    return { data, meta };
  },

  // 2. 重写默认的 findOne 方法 - 获取单篇文章并增加浏览量
  async findOne(ctx) {
    const { id } = ctx.params;
    
    try {
      // 先获取文章
      const response = await super.findOne(ctx);
      
      // 增加浏览量（异步执行，不阻塞响应）
      setImmediate(async () => {
        try {
          const currentArticle = await strapi.entityService.findOne('api::article.article', id, {
            fields: ['view_count']
          });
          
          if (currentArticle) {
            await strapi.entityService.update('api::article.article', id, {
              data: {
                view_count: (currentArticle.view_count || 0) + 1
              }
            });
          }
        } catch (error) {
          strapi.log.error('更新浏览量失败:', error);
        }
      });
      
      return response;
    } catch (error) {
      return ctx.badRequest('文章不存在');
    }
  },

  // 3. 重写默认的 create 方法 - 创建文章时添加额外逻辑
  async create(ctx) {
    const { data } = ctx.request.body;
    
    // 数据验证
    if (!data.title || !data.content) {
      return ctx.badRequest('标题和内容不能为空');
    }
    
    // 自动设置作者（从当前用户获取）
    if (ctx.state.user) {
      data.author = ctx.state.user.username || ctx.state.user.email;
    }
    
    // 自动生成摘要（如果没有提供）
    if (!data.excerpt && data.content) {
      data.excerpt = this.generateExcerpt(data.content);
    }
    
    // 调用父类的 create 方法
    const response = await super.create(ctx);
    
    // 创建成功后的额外操作
    strapi.log.info(`新文章创建成功: ${data.title}`);
    
    return response;
  },

  // 4. 重写默认的 update 方法 - 更新文章时的权限检查
  async update(ctx) {
    const { id } = ctx.params;
    const { data } = ctx.request.body;
    
    // 检查文章是否存在
    const existingArticle = await strapi.entityService.findOne('api::article.article', id);
    if (!existingArticle) {
      return ctx.notFound('文章不存在');
    }
    
    // 权限检查：只有作者或管理员可以编辑
    const user = ctx.state.user;
    const isOwner = existingArticle.author === user?.username;
    const isAdmin = user?.role?.type === 'admin';
    
    if (!isOwner && !isAdmin) {
      return ctx.forbidden('您没有权限编辑此文章');
    }
    
    // 更新摘要（如果内容发生变化）
    if (data.content && data.content !== existingArticle.content) {
      data.excerpt = this.generateExcerpt(data.content);
    }
    
    return await super.update(ctx);
  },

  // 5. 自定义方法 - 根据 slug 查找文章
  async findBySlug(ctx) {
    const { slug } = ctx.params;
    
    // 参数验证
    if (!slug) {
      return ctx.badRequest('slug 参数是必需的');
    }
    
    try {
      // 使用 entityService 查询
      const articles = await strapi.entityService.findMany('api::article.article', {
        filters: { 
          slug: { $eq: slug },
          publishedAt: { $notNull: true }  // 只查找已发布的文章
        },
        populate: {
          featured_image: true,  // 填充特色图片
        },
      });
      
      if (!articles || articles.length === 0) {
        return ctx.notFound('文章不存在');
      }
      
      // 使用 sanitizeOutput 清理输出数据
      const sanitizedEntity = await this.sanitizeOutput(articles[0], ctx);
      
      return this.transformResponse(sanitizedEntity);
    } catch (error) {
      strapi.log.error('查找文章失败:', error);
      return ctx.internalServerError('服务器内部错误');
    }
  },

  // 6. 自定义方法 - 获取热门文章
  async findPopular(ctx) {
    const { limit = 10 } = ctx.query;
    
    try {
      const entities = await strapi.entityService.findMany('api::article.article', {
        sort: { view_count: 'desc' },
        pagination: { 
          start: 0, 
          limit: Math.min(parseInt(limit), 50)  // 限制最大数量
        },
        populate: {
          featured_image: {
            select: ['url', 'alternativeText']
          }
        },
        publicationState: 'live'  // 只获取已发布的文章
      });
      
      const sanitizedEntities = await this.sanitizeOutput(entities, ctx);
      
      return this.transformResponse(sanitizedEntities);
    } catch (error) {
      return ctx.internalServerError('获取热门文章失败');
    }
  },

  // 7. 自定义方法 - 搜索文章
  async search(ctx) {
    const { q: query, page = 1, pageSize = 10 } = ctx.query;
    
    // 参数验证
    if (!query || query.trim().length < 2) {
      return ctx.badRequest('搜索关键词至少需要2个字符');
    }
    
    try {
      const entities = await strapi.entityService.findMany('api::article.article', {
        filters: {
          $or: [
            { title: { $containsi: query } },
            { content: { $containsi: query } },
            { excerpt: { $containsi: query } },
            { tags: { $containsi: query } }
          ],
          publishedAt: { $notNull: true }
        },
        sort: { createdAt: 'desc' },
        pagination: {
          page: parseInt(page),
          pageSize: Math.min(parseInt(pageSize), 25)
        },
        populate: {
          featured_image: {
            select: ['url', 'alternativeText']
          }
        }
      });
      
      const sanitizedEntities = await this.sanitizeOutput(entities, ctx);
      
      return this.transformResponse(sanitizedEntities);
    } catch (error) {
      return ctx.internalServerError('搜索失败');
    }
  },

  // 8. 自定义方法 - 获取相关文章
  async findRelated(ctx) {
    const { id } = ctx.params;
    const { limit = 5 } = ctx.query;
    
    try {
      // 先获取当前文章的标签
      const currentArticle = await strapi.entityService.findOne('api::article.article', id, {
        fields: ['tags']
      });
      
      if (!currentArticle) {
        return ctx.notFound('文章不存在');
      }
      
      let relatedArticles = [];
      
      // 如果有标签，根据标签查找相关文章
      if (currentArticle.tags && currentArticle.tags.length > 0) {
        relatedArticles = await strapi.entityService.findMany('api::article.article', {
          filters: {
            id: { $ne: id },  // 排除当前文章
            tags: { $in: currentArticle.tags },
            publishedAt: { $notNull: true }
          },
          sort: { createdAt: 'desc' },
          pagination: { limit: parseInt(limit) },
          populate: {
            featured_image: {
              select: ['url', 'alternativeText']
            }
          }
        });
      }
      
      // 如果相关文章不够，补充最新文章
      if (relatedArticles.length < limit) {
        const additionalArticles = await strapi.entityService.findMany('api::article.article', {
          filters: {
            id: { $ne: id },
            publishedAt: { $notNull: true }
          },
          sort: { createdAt: 'desc' },
          pagination: { limit: limit - relatedArticles.length },
          populate: {
            featured_image: {
              select: ['url', 'alternativeText']
            }
          }
        });
        
        relatedArticles = [...relatedArticles, ...additionalArticles];
      }
      
      const sanitizedEntities = await this.sanitizeOutput(relatedArticles, ctx);
      
      return this.transformResponse(sanitizedEntities);
    } catch (error) {
      return ctx.internalServerError('获取相关文章失败');
    }
  },

  // 9. 辅助方法 - 生成文章摘要
  generateExcerpt(content, maxLength = 200) {
    if (!content) return '';
    
    // 移除HTML标签
    const plainText = content.replace(/<[^>]*>/g, '');
    
    // 截取指定长度
    if (plainText.length <= maxLength) {
      return plainText;
    }
    
    return plainText.substring(0, maxLength).trim() + '...';
  },

  // 10. 辅助方法 - 验证用户权限
  async checkUserPermission(ctx, articleId, requiredPermission = 'update') {
    const user = ctx.state.user;
    
    if (!user) {
      return { hasPermission: false, reason: '用户未登录' };
    }
    
    // 管理员拥有所有权限
    if (user.role?.type === 'admin') {
      return { hasPermission: true };
    }
    
    // 检查是否是文章作者
    const article = await strapi.entityService.findOne('api::article.article', articleId, {
      fields: ['author']
    });
    
    if (!article) {
      return { hasPermission: false, reason: '文章不存在' };
    }
    
    const isOwner = article.author === user.username || article.author === user.email;
    
    return {
      hasPermission: isOwner,
      reason: isOwner ? null : '您不是文章作者'
    };
  }

}));
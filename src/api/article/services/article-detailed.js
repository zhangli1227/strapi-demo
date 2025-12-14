'use strict';

/**
 * 服务层 - 详细示例  
 * 作用：接收控制器调用，执行具体的业务逻辑和数据库操作
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::article.article', ({ strapi }) => ({

  // ========== 控制器 → 服务层 的连接示例 ==========

  // 1. 控制器调用: getPopularArticles() ← 来自 controller.findPopular()
  async getPopularArticles(limit = 10) {
    console.log('🔧 服务层接收调用: getPopularArticles, limit:', limit);
    
    try {
      // ========== 服务层 → 数据库 的连接 ==========
      console.log('💾 服务层执行数据库查询: 按浏览量排序');
      
      const articles = await strapi.entityService.findMany('api::article.article', {
        sort: { view_count: 'desc' },           // 按浏览量降序
        pagination: { 
          start: 0, 
          limit: Math.min(parseInt(limit), 50)  // 限制最大数量
        },
        populate: {
          featured_image: {
            select: ['url', 'alternativeText']   // 只选择需要的字段
          }
        },
        publicationState: 'live'                // 只获取已发布的
      });
      
      console.log('✅ 服务层返回数据:', articles.length, '篇文章');
      return articles;
      
    } catch (error) {
      console.log('❌ 服务层数据库操作失败:', error.message);
      throw new Error('获取热门文章失败: ' + error.message);
    }
  },

  // 2. 控制器调用: searchArticles() ← 来自 controller.search()
  async searchArticles(query) {
    console.log('🔧 服务层接收调用: searchArticles, query:', query);
    
    try {
      // ========== 复杂的数据库查询 ==========
      console.log('💾 服务层执行搜索查询');
      
      const articles = await strapi.entityService.findMany('api::article.article', {
        filters: {
          $or: [                                // 多字段搜索
            { title: { $containsi: query } },   // 标题包含关键词
            { content: { $containsi: query } }, // 内容包含关键词  
            { excerpt: { $containsi: query } }, // 摘要包含关键词
            { tags: { $containsi: query } }     // 标签包含关键词
          ],
          publishedAt: { $notNull: true }       // 只搜索已发布的
        },
        sort: { createdAt: 'desc' },
        pagination: { limit: 25 },
        populate: {
          featured_image: {
            select: ['url', 'alternativeText']
          }
        }
      });
      
      console.log('✅ 服务层搜索完成:', articles.length, '个结果');
      return articles;
      
    } catch (error) {
      console.log('❌ 服务层搜索失败:', error.message);
      throw new Error('搜索文章失败: ' + error.message);
    }
  },

  // 3. 控制器调用: findBySlug() ← 来自 controller.findBySlug()
  async findBySlug(slug) {
    console.log('🔧 服务层接收调用: findBySlug, slug:', slug);
    
    try {
      // ========== 精确查询 ==========
      console.log('💾 服务层执行 slug 查询');
      
      const articles = await strapi.entityService.findMany('api::article.article', {
        filters: { 
          slug: { $eq: slug },                  // 精确匹配 slug
          publishedAt: { $notNull: true }       // 只查已发布的
        },
        populate: {
          featured_image: true,                 // 填充特色图片
        },
      });
      
      const article = articles[0] || null;
      console.log('✅ 服务层查询完成:', article ? '找到文章' : '未找到文章');
      
      return article;
      
    } catch (error) {
      console.log('❌ 服务层查询失败:', error.message);
      throw new Error('根据 slug 查找文章失败: ' + error.message);
    }
  },

  // 4. 控制器调用: incrementViewCount() ← 来自 controller.incrementViews()
  async incrementViewCount(articleId) {
    console.log('🔧 服务层接收调用: incrementViewCount, id:', articleId);
    
    try {
      // ========== 先查询当前数据 ==========
      console.log('💾 服务层查询当前浏览量');
      
      const currentArticle = await strapi.entityService.findOne('api::article.article', articleId, {
        fields: ['view_count']
      });
      
      if (!currentArticle) {
        throw new Error('文章不存在');
      }
      
      // ========== 更新数据 ==========
      console.log('💾 服务层更新浏览量');
      
      const updatedArticle = await strapi.entityService.update('api::article.article', articleId, {
        data: {
          view_count: (currentArticle.view_count || 0) + 1
        }
      });
      
      console.log('✅ 服务层更新完成, 新浏览量:', updatedArticle.view_count);
      return updatedArticle;
      
    } catch (error) {
      console.log('❌ 服务层更新失败:', error.message);
      throw new Error('增加浏览量失败: ' + error.message);
    }
  },

  // 5. 控制器调用: findArticlesWithFilters() ← 来自 controller.find()
  async findArticlesWithFilters(options) {
    console.log('🔧 服务层接收调用: findArticlesWithFilters, options:', options);
    
    const { page, pageSize, featured } = options;
    
    try {
      // ========== 构建动态查询条件 ==========
      const filters = {
        publishedAt: { $notNull: true }         // 基础条件：已发布
      };
      
      // 如果指定了 featured 参数
      if (typeof featured === 'boolean') {
        filters.is_featured = featured;
        console.log('💾 服务层添加推荐文章过滤条件:', featured);
      }
      
      console.log('💾 服务层执行分页查询');
      
      const articles = await strapi.entityService.findMany('api::article.article', {
        filters,
        sort: { createdAt: 'desc' },
        pagination: {
          page: page,
          pageSize: pageSize
        },
        populate: {
          featured_image: {
            select: ['url', 'alternativeText']
          }
        }
      });
      
      console.log('✅ 服务层查询完成:', articles.length, '篇文章');
      return articles;
      
    } catch (error) {
      console.log('❌ 服务层查询失败:', error.message);
      throw new Error('获取文章列表失败: ' + error.message);
    }
  },

  // 6. 控制器调用: createArticle() ← 来自 controller.create()
  async createArticle(articleData) {
    console.log('🔧 服务层接收调用: createArticle');
    console.log('📝 接收到的数据:', { title: articleData.title, author: articleData.author });
    
    try {
      // ========== 数据预处理（服务层业务逻辑）==========
      const processedData = {
        ...articleData,
        view_count: 0,                          // 初始浏览量
        is_featured: articleData.is_featured || false,
        createdAt: new Date()
      };
      
      // ========== 执行创建操作 ==========
      console.log('💾 服务层执行创建操作');
      
      const newArticle = await strapi.entityService.create('api::article.article', {
        data: processedData,
        populate: {
          featured_image: true
        }
      });
      
      console.log('✅ 服务层创建完成, 文章ID:', newArticle.id);
      
      // ========== 创建后的业务逻辑 ==========
      // 例如：发送通知、更新缓存等
      await this.afterArticleCreated(newArticle);
      
      return newArticle;
      
    } catch (error) {
      console.log('❌ 服务层创建失败:', error.message);
      throw new Error('创建文章失败: ' + error.message);
    }
  },

  // ========== 内部业务逻辑方法 ==========

  // 文章创建后的处理
  async afterArticleCreated(article) {
    console.log('🔧 服务层执行创建后处理:', article.title);
    
    try {
      // 示例：更新作者的文章计数
      // await this.updateAuthorArticleCount(article.author);
      
      // 示例：清除相关缓存
      // await this.clearArticleCache();
      
      // 示例：发送通知
      // await this.sendNewArticleNotification(article);
      
      console.log('✅ 创建后处理完成');
    } catch (error) {
      console.log('⚠️ 创建后处理失败:', error.message);
      // 这里通常不抛出错误，避免影响主流程
    }
  },

  // ========== 数据库操作的封装方法 ==========

  // 根据多个条件查找文章
  async findArticlesByConditions(conditions) {
    console.log('🔧 服务层通用查询方法');
    
    return await strapi.entityService.findMany('api::article.article', {
      filters: conditions,
      populate: '*'
    });
  },

  // 批量更新文章
  async batchUpdateArticles(articleIds, updateData) {
    console.log('🔧 服务层批量更新方法');
    
    const promises = articleIds.map(id => 
      strapi.entityService.update('api::article.article', id, {
        data: updateData
      })
    );
    
    return await Promise.all(promises);
  }

}));

/**
 * 服务层职责总结:
 * 
 * 1. 接收控制器的调用
 * 2. 执行具体的业务逻辑
 * 3. 进行数据库操作 (CRUD)
 * 4. 处理复杂的查询条件
 * 5. 数据验证和转换
 * 6. 错误处理和日志记录
 * 7. 调用其他服务或外部API
 * 8. 缓存管理
 * 
 * 连接方式:
 * - 控制器通过 strapi.service('api::article.article').methodName() 调用
 * - 服务层通过 strapi.entityService 操作数据库
 * - 服务层可以调用其他服务: strapi.service('api::other.other')
 */
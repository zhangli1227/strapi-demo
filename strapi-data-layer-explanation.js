/**
 * Strapi 数据访问层详解
 * 展示服务层如何调用 Strapi 内置方法
 */

// ========== 1. 你的服务层方法 ==========
const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::article.article', ({ strapi }) => ({

  // 你写的服务方法
  async getPopularArticles(limit = 10) {
    console.log('📝 你的服务层方法被调用');
    
    // ========== 2. 调用 Strapi EntityService ==========
    // 这是 Strapi 提供的高级数据访问接口
    const articles = await strapi.entityService.findMany('api::article.article', {
      //                   ↑ 这是 Strapi 内置的方法
      sort: { view_count: 'desc' },
      pagination: { limit },
      populate: { featured_image: true }
    });
    
    console.log('✅ Strapi EntityService 返回数据');
    return articles;
  },

  // ========== 展示不同层次的 Strapi 内置方法 ==========

  // 方式1: 使用 EntityService (推荐，高级接口)
  async findArticlesWithEntityService() {
    console.log('🔧 使用 EntityService (最高级接口)');
    
    return await strapi.entityService.findMany('api::article.article', {
      //           ↑ Strapi 内置方法
      filters: { 
        publishedAt: { $notNull: true } 
      },
      sort: { createdAt: 'desc' },
      populate: '*'
    });
  },

  // 方式2: 使用 Database Service (中级接口)
  async findArticlesWithDatabaseService() {
    console.log('🔧 使用 Database Service (中级接口)');
    
    return await strapi.db.query('api::article.article').findMany({
      //           ↑ Strapi 内置的数据库服务
      where: { 
        publishedAt: { $notNull: true } 
      },
      orderBy: { createdAt: 'desc' },
      populate: { featured_image: true }
    });
  },

  // 方式3: 使用原生 Knex 查询 (低级接口)
  async findArticlesWithKnex() {
    console.log('🔧 使用 Knex 原生查询 (低级接口)');
    
    return await strapi.db.connection('articles')
      //           ↑ 获取 Knex 连接实例
      .select('*')
      .whereNotNull('published_at')
      .orderBy('created_at', 'desc');
  },

  // ========== 详细展示 EntityService 的内置方法 ==========

  async demonstrateEntityServiceMethods() {
    console.log('📚 展示 EntityService 的所有内置方法');

    // 1. 查询方法
    const findManyResult = await strapi.entityService.findMany('api::article.article', {
      filters: { title: { $containsi: 'JavaScript' } }
    });

    const findOneResult = await strapi.entityService.findOne('api::article.article', 1, {
      populate: '*'
    });

    // 2. 创建方法
    const createResult = await strapi.entityService.create('api::article.article', {
      data: {
        title: '新文章',
        content: '内容...',
        author: 'admin'
      }
    });

    // 3. 更新方法
    const updateResult = await strapi.entityService.update('api::article.article', 1, {
      data: { view_count: 100 }
    });

    // 4. 删除方法
    const deleteResult = await strapi.entityService.delete('api::article.article', 1);

    // 5. 计数方法
    const countResult = await strapi.entityService.count('api::article.article', {
      filters: { is_featured: true }
    });

    return {
      findMany: findManyResult,
      findOne: findOneResult,
      create: createResult,
      update: updateResult,
      delete: deleteResult,
      count: countResult
    };
  },

  // ========== 展示 Database Service 的内置方法 ==========

  async demonstrateDatabaseServiceMethods() {
    console.log('📚 展示 Database Service 的内置方法');

    const query = strapi.db.query('api::article.article');
    //            ↑ 获取查询构建器

    // 1. 查询方法
    const findMany = await query.findMany({
      where: { is_featured: true },
      orderBy: { createdAt: 'desc' },
      limit: 10
    });

    const findOne = await query.findOne({
      where: { slug: 'my-article' }
    });

    // 2. 创建方法
    const create = await query.create({
      data: {
        title: '数据库服务创建的文章',
        content: '内容...'
      }
    });

    // 3. 更新方法
    const update = await query.update({
      where: { id: 1 },
      data: { view_count: 200 }
    });

    // 4. 删除方法
    const deleteMany = await query.deleteMany({
      where: { view_count: { $lt: 10 } }
    });

    // 5. 计数方法
    const count = await query.count({
      where: { author: 'admin' }
    });

    return { findMany, findOne, create, update, deleteMany, count };
  },

  // ========== 展示原生 Knex 查询 ==========

  async demonstrateKnexMethods() {
    console.log('📚 展示 Knex 原生查询方法');

    const knex = strapi.db.connection;
    //            ↑ 获取 Knex 实例

    // 1. 基本查询
    const articles = await knex('articles')
      .select('*')
      .where('is_featured', true)
      .orderBy('created_at', 'desc')
      .limit(10);

    // 2. 复杂查询
    const popularArticles = await knex('articles')
      .select('id', 'title', 'view_count')
      .where('view_count', '>', 100)
      .andWhere('published_at', 'is not', null)
      .orderBy('view_count', 'desc');

    // 3. 聚合查询
    const stats = await knex('articles')
      .select(
        knex.raw('COUNT(*) as total'),
        knex.raw('AVG(view_count) as avg_views'),
        knex.raw('MAX(view_count) as max_views')
      )
      .first();

    // 4. 连接查询 (如果有关联表)
    const articlesWithAuthors = await knex('articles')
      .select('articles.*', 'users.username')
      .leftJoin('users', 'articles.author_id', 'users.id')
      .where('articles.published_at', 'is not', null);

    return { articles, popularArticles, stats, articlesWithAuthors };
  }

}));

/**
 * 🎯 总结：服务层调用的都是 Strapi 内置方法
 * 
 * 1. EntityService (推荐使用)
 *    - strapi.entityService.findMany()
 *    - strapi.entityService.findOne()  
 *    - strapi.entityService.create()
 *    - strapi.entityService.update()
 *    - strapi.entityService.delete()
 *    - strapi.entityService.count()
 * 
 * 2. Database Service (中级使用)
 *    - strapi.db.query().findMany()
 *    - strapi.db.query().findOne()
 *    - strapi.db.query().create()
 *    - strapi.db.query().update()
 *    - strapi.db.query().deleteMany()
 * 
 * 3. Knex 原生查询 (高级使用)
 *    - strapi.db.connection.select()
 *    - strapi.db.connection.where()
 *    - strapi.db.connection.join()
 *    - strapi.db.connection.raw()
 * 
 * 你的服务层只是：
 * - 组织这些调用
 * - 添加业务逻辑
 * - 处理数据转换
 * - 错误处理
 * 
 * 实际的数据库操作都是 Strapi 框架完成的！
 */
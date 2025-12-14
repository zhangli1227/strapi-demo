# 🔗 Strapi 三层架构连接详解

## 📊 完整的请求流程

```
用户请求: GET /api/articles/popular?limit=5
    ↓
┌─────────────────────────────────────────────────────────────┐
│                    1. 路由层 (Routes)                        │
│  文件: src/api/article/routes/article.js                    │
│                                                             │
│  {                                                          │
│    method: 'GET',                                           │
│    path: '/articles/popular',                               │
│    handler: 'article.findPopular'  ← 指定控制器方法         │
│  }                                                          │
└─────────────────────────────────────────────────────────────┘
    ↓ Strapi 根据 handler 调用对应的控制器方法
┌─────────────────────────────────────────────────────────────┐
│                   2. 控制器层 (Controllers)                  │
│  文件: src/api/article/controllers/article.js               │
│                                                             │
│  async findPopular(ctx) {                                   │
│    const { limit } = ctx.query;  ← 获取请求参数             │
│                                                             │
│    // 调用服务层方法 ↓                                       │
│    const articles = await strapi                            │
│      .service('api::article.article')                       │
│      .getPopularArticles(limit);                            │
│                                                             │
│    return this.transformResponse(articles);                 │
│  }                                                          │
└─────────────────────────────────────────────────────────────┘
    ↓ 通过 strapi.service() 调用服务层
┌─────────────────────────────────────────────────────────────┐
│                    3. 服务层 (Services)                      │
│  文件: src/api/article/services/article.js                  │
│                                                             │
│  async getPopularArticles(limit) {                          │
│    // 执行数据库查询 ↓                                       │
│    return await strapi.entityService.findMany(             │
│      'api::article.article', {                              │
│        sort: { view_count: 'desc' },                        │
│        pagination: { limit }                                │
│      }                                                      │
│    );                                                       │
│  }                                                          │
└─────────────────────────────────────────────────────────────┘
    ↓ 通过 strapi.entityService 操作数据库
┌─────────────────────────────────────────────────────────────┐
│                     4. 数据库层                              │
│                                                             │
│  SELECT * FROM articles                                     │
│  ORDER BY view_count DESC                                   │
│  LIMIT 5;                                                   │
└─────────────────────────────────────────────────────────────┘
    ↓ 数据返回
┌─────────────────────────────────────────────────────────────┐
│                    5. 响应返回                               │
│                                                             │
│  {                                                          │
│    "data": [                                                │
│      {                                                      │
│        "id": 1,                                             │
│        "title": "热门文章1",                                 │
│        "view_count": 1500                                   │
│      }                                                      │
│    ]                                                        │
│  }                                                          │
└─────────────────────────────────────────────────────────────┘
```

## 🔧 连接机制详解

### 1. 路由 → 控制器 连接

**路由配置:**
```javascript
{
  method: 'GET',
  path: '/articles/popular',
  handler: 'article.findPopular'  // 格式: '控制器名.方法名'
}
```

**Strapi 内部处理:**
```javascript
// Strapi 内部会这样调用:
const controller = strapi.controller('api::article.article');
await controller.findPopular(ctx);
```

### 2. 控制器 → 服务层 连接

**控制器中的调用:**
```javascript
// 在控制器方法中
const articles = await strapi.service('api::article.article').getPopularArticles(limit);
//                     ↑                    ↑                      ↑
//                 服务标识符            服务实例               服务方法
```

**连接原理:**
- `strapi.service()` 是 Strapi 提供的服务获取方法
- `'api::article.article'` 是服务的唯一标识符
- 返回对应的服务实例，可以调用其方法

### 3. 服务层 → 数据库 连接

**服务层中的数据库操作:**
```javascript
// 在服务方法中
const articles = await strapi.entityService.findMany('api::article.article', {
//                    ↑                      ↑
//              Strapi 实体服务        内容类型标识符
  sort: { view_count: 'desc' },
  pagination: { limit }
});
```

**连接原理:**
- `strapi.entityService` 是 Strapi 的数据访问层
- 提供统一的 CRUD 操作接口
- 自动处理权限、验证、关联等

## 🎯 实际调用示例

### 示例 1: 创建文章的完整流程

```javascript
// 1. 路由配置
{
  method: 'POST',
  path: '/articles',
  handler: 'article.create'
}

// 2. 控制器方法
async create(ctx) {
  const { data } = ctx.request.body;
  
  // 数据验证
  if (!data.title) {
    return ctx.badRequest('标题不能为空');
  }
  
  // 调用服务层
  const article = await strapi
    .service('api::article.article')
    .createArticle(data);
  
  return this.transformResponse(article);
}

// 3. 服务层方法
async createArticle(articleData) {
  // 业务逻辑处理
  const processedData = {
    ...articleData,
    view_count: 0,
    created_at: new Date()
  };
  
  // 数据库操作
  return await strapi.entityService.create('api::article.article', {
    data: processedData
  });
}
```

### 示例 2: 跨服务调用

```javascript
// 在 article 服务中调用 user 服务
async createArticle(articleData) {
  // 验证作者是否存在
  const author = await strapi
    .service('plugin::users-permissions.user')
    .findOne(articleData.authorId);
  
  if (!author) {
    throw new Error('作者不存在');
  }
  
  // 创建文章
  const article = await strapi.entityService.create('api::article.article', {
    data: articleData
  });
  
  // 更新作者的文章计数
  await strapi
    .service('plugin::users-permissions.user')
    .incrementArticleCount(articleData.authorId);
  
  return article;
}
```

## 🔄 数据流向总结

```
HTTP 请求
    ↓
路由匹配 (URL → Handler)
    ↓
控制器方法 (请求处理 + 参数验证)
    ↓
服务层方法 (业务逻辑 + 数据操作)
    ↓
数据库操作 (CRUD)
    ↓
数据返回 (服务层 → 控制器 → 客户端)
```

## 🎪 关键连接点

1. **路由 → 控制器**: 通过 `handler` 字段指定
2. **控制器 → 服务**: 通过 `strapi.service()` 调用
3. **服务 → 数据库**: 通过 `strapi.entityService` 操作
4. **服务 → 服务**: 通过 `strapi.service()` 跨服务调用

这种分层架构的好处:
- **职责分离**: 每层专注自己的职责
- **代码复用**: 服务层方法可以被多个控制器调用
- **易于测试**: 可以单独测试每一层
- **易于维护**: 修改业务逻辑只需要改服务层
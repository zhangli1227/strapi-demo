# 🔍 服务层：你的代码 vs Strapi 内置方法

## 📊 对比分析

### ❌ 你不需要写的（Strapi 已经提供）

```javascript
// ❌ 你不需要写 SQL 查询
const articles = `
  SELECT * FROM articles 
  WHERE view_count > 100 
  ORDER BY created_at DESC 
  LIMIT 10
`;

// ❌ 你不需要写数据库连接
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'password',
  database: 'strapi'
});

// ❌ 你不需要写 CRUD 操作
function createArticle(data) {
  return new Promise((resolve, reject) => {
    connection.query(
      'INSERT INTO articles SET ?', 
      data, 
      (error, results) => {
        if (error) reject(error);
        else resolve(results);
      }
    );
  });
}
```

### ✅ 你只需要写的（业务逻辑层）

```javascript
// ✅ 你只需要调用 Strapi 提供的方法
async getPopularArticles(limit = 10) {
  // 1. 调用 Strapi 内置方法
  const articles = await strapi.entityService.findMany('api::article.article', {
    sort: { view_count: 'desc' },
    pagination: { limit },
    populate: { featured_image: true }
  });
  
  // 2. 添加你的业务逻辑
  const processedArticles = articles.map(article => ({
    ...article,
    isPopular: article.view_count > 1000,
    readingTime: this.calculateReadingTime(article.content)
  }));
  
  return processedArticles;
}

// ✅ 你的辅助方法
calculateReadingTime(content) {
  const wordsPerMinute = 200;
  const wordCount = content.split(' ').length;
  return Math.ceil(wordCount / wordsPerMinute);
}
```

## 🏗️ Strapi 为你提供的内置方法

### 1. EntityService 方法（最常用）

```javascript
// 查询方法
await strapi.entityService.findMany('api::article.article', options)
await strapi.entityService.findOne('api::article.article', id, options)
await strapi.entityService.count('api::article.article', options)

// 操作方法  
await strapi.entityService.create('api::article.article', { data })
await strapi.entityService.update('api::article.article', id, { data })
await strapi.entityService.delete('api::article.article', id)
```

### 2. Database Service 方法

```javascript
const query = strapi.db.query('api::article.article');

// 查询方法
await query.findMany({ where, orderBy, limit })
await query.findOne({ where })
await query.count({ where })

// 操作方法
await query.create({ data })
await query.update({ where, data })
await query.deleteMany({ where })
```

### 3. 原生 Knex 方法（高级用法）

```javascript
const knex = strapi.db.connection;

// SQL 构建器
await knex('articles').select('*').where('id', 1)
await knex('articles').insert(data)
await knex('articles').where('id', 1).update(data)
await knex('articles').where('id', 1).del()
```

## 🎯 你的服务层职责

### ✅ 你应该做的：

1. **组织 Strapi 方法调用**
```javascript
async getArticleWithRelated(id) {
  // 获取文章
  const article = await strapi.entityService.findOne('api::article.article', id);
  
  // 获取相关文章
  const related = await strapi.entityService.findMany('api::article.article', {
    filters: { tags: { $in: article.tags } }
  });
  
  return { article, related };
}
```

2. **添加业务逻辑**
```javascript
async createArticleWithValidation(data) {
  // 业务验证
  if (data.content.length < 100) {
    throw new Error('文章内容太短');
  }
  
  // 数据处理
  const processedData = {
    ...data,
    excerpt: data.content.substring(0, 200),
    readingTime: this.calculateReadingTime(data.content)
  };
  
  // 调用 Strapi 方法
  return await strapi.entityService.create('api::article.article', {
    data: processedData
  });
}
```

3. **错误处理**
```javascript
async safeUpdateArticle(id, data) {
  try {
    return await strapi.entityService.update('api::article.article', id, { data });
  } catch (error) {
    strapi.log.error('更新文章失败:', error);
    throw new Error('文章更新失败，请稍后重试');
  }
}
```

4. **数据转换**
```javascript
async getArticlesForAPI() {
  const articles = await strapi.entityService.findMany('api::article.article');
  
  // 转换为 API 格式
  return articles.map(article => ({
    id: article.id,
    title: article.title,
    summary: article.excerpt || article.content.substring(0, 100),
    publishDate: article.publishedAt,
    author: article.author,
    url: `/articles/${article.slug}`
  }));
}
```

### ❌ 你不需要做的：

1. **写 SQL 查询** - Strapi EntityService 处理
2. **管理数据库连接** - Strapi 自动管理
3. **处理数据库驱动** - Strapi 抽象化了
4. **写基础 CRUD** - Strapi 自动提供
5. **处理数据库迁移** - Strapi 自动处理

## 🔄 完整的调用链

```
你的服务方法
    ↓ 调用
strapi.entityService.findMany()  ← Strapi 提供
    ↓ 内部调用
strapi.db.query().findMany()    ← Strapi 提供
    ↓ 内部调用  
knex.select().where()           ← Knex.js 提供
    ↓ 内部调用
better-sqlite3.prepare()        ← 数据库驱动
    ↓ 执行
SQLite 数据库                   ← 实际数据库
```

## 💡 关键理解

**你的服务层 = 业务逻辑 + Strapi 方法调用**

- **不是**重新发明轮子
- **而是**组织和扩展 Strapi 的能力
- **专注于**业务需求和数据处理
- **利用**Strapi 强大的数据访问能力

这就是为什么 Strapi 这么强大 - 它为你处理了所有底层的数据库操作，让你专注于业务逻辑！
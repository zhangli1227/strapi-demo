'use strict';

/**
 * article controller
 */

//创建一个包含默认crud操作的控制器
//find(ctx), findOne(ctx), create(ctx), update(ctx), delete(ctx)
const { createCoreController } = require('@strapi/strapi').factories;

module.exports = createCoreController('api::article.article');
'use strict';

/**
 * `is-owner` policy
 * 检查用户是否是文章的作者
 */

module.exports = async (policyContext, config, { strapi }) => {
  const { user } = policyContext.state;
  const { id } = policyContext.params;

  if (!user) {
    return false;
  }

  // 如果是管理员，允许所有操作
  if (user.role && user.role.type === 'admin') {
    return true;
  }

  // 检查文章是否存在且用户是作者
  const article = await strapi.entityService.findOne('api::article.article', id, {
    fields: ['author'],
  });

  if (!article) {
    return false;
  }

  // 检查作者是否匹配（这里假设 author 字段存储用户名或ID）
  return article.author === user.username || article.author === user.id.toString();
};
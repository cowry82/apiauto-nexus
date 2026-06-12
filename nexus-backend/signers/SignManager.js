const OpenAPISigner = require('./OpenAPISigner');
const FrontendSigner = require('./FrontendSigner');
const { signerLogger } = require('../utils/logger');

/**
 * SignManager 类 - 签名管理器
 * 负责管理不同的签名器（OpenAPI 签名器和前端签名器）
 * 根据签名类型调用对应的签名器生成签名头
 */
class SignManager {
  /**
   * 构造函数
   * 初始化签名器实例，包括 openapi 和 frontend 两种签名器
   */
  constructor() {
    // 初始化签名器映射表
    this.signers = {
      openapi: new OpenAPISigner(),    // OpenAPI 签名器，用于后端服务间调用
      frontend: new FrontendSigner()   // 前端签名器，用于前端请求签名
    };
  }

  /**
   * 注册新的签名器
   * @param {string} name - 签名器名称
   * @param {Object} signer - 签名器实例
   */
  registerSigner(name, signer) {
    // 将新的签名器添加到签名器映射表中
    this.signers[name] = signer;
  }

  /**
   * 获取指定名称的签名器
   * @param {string} name - 签名器名称
   * @returns {Object} 签名器实例
   * @throws {Error} 当签名器不存在时抛出错误
   */
  getSigner(name) {
    // 检查签名器是否存在
    if (!(name in this.signers)) {
      throw new Error(`签名器不存在：${name}`);
    }
    // 返回对应的签名器实例
    return this.signers[name];
  }

  /**
   * 生成签名头
   * @param {string} signType - 签名类型（'openapi' 或 'frontend'）
   * @param {Object} data - 需要签名的数据
   * @param {string} apiSecret - API 密钥
   * @param {string} apiKey - API Key（可选）
   * @param {string} method - HTTP 方法，默认为 POST
   * @returns {Object} 包含签名头的对象
   */
  sign(signType, data, apiSecret, apiKey = '', method = 'POST') {
    const startTime = Date.now();
    
    signerLogger.debug('开始生成签名', {
      signType,
      method,
      hasApiKey: !!apiKey,
      hasData: !!data
    });

    // 获取对应的签名器
    const signer = this.getSigner(signType);
    
    signerLogger.debug('获取签名器', {
      signType,
      signerName: signer.constructor.name,
      signMethodLength: signer.sign.length
    });
    
    // 根据签名器的 sign 方法参数数量决定调用方式
    // FrontendSigner.sign(data, apiSecret, method) - 3 个参数
    // OpenAPISigner.sign(data, apiSecret) - 2 个参数
    let headers;
    if (signer.sign.length === 3) {
      // 需要 method 参数的签名器（FrontendSigner）
      signerLogger.debug('使用 FrontendSigner 签名方式');
      headers = signer.sign(data, apiSecret, method);
    } else {
      // 不需要 method 参数的签名器（OpenAPISigner）
      signerLogger.debug('使用 OpenAPISigner 签名方式');
      headers = signer.sign(data, apiSecret);
    }

    // 如果提供了 apiKey，添加到签名头中
    if (apiKey) {
      if ('X-BT-APIKEY' in headers) {
        headers['X-BT-APIKEY'] = apiKey;
      } else {
        headers['API-KEY'] = apiKey;
      }
    }

    const duration = Date.now() - startTime;
    signerLogger.info('签名生成成功', {
      signType,
      duration: `${duration}ms`,
      headers: Object.keys(headers).join(', ')
    });

    // 返回包含签名的请求头
    return headers;
  }
}

module.exports = SignManager;
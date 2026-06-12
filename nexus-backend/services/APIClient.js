const axios = require('axios');
const { SignManager } = require('../signers');
const PriceManager = require('./PriceManager');
const { defaultLogger, signerLogger } = require('../utils/logger');

/**
 * APIClient 类
 * 用于处理 API 请求的通用客户端
 * 支持签名、超时控制、错误处理等功能
 */
class APIClient {
  /**
   * 构造函数
   * @param {string|null} apiKey - API 密钥
   * @param {string|null} apiSecret - API 密钥密码
   * @param {string|null} baseUrl - API 基础 URL
   */
  constructor(apiKey = null, apiSecret = null, baseUrl = null, environmentId = null) {
    // 只使用传入的 API 密钥，不再从环境变量读取
    this.apiKey = apiKey || '';
    this.apiSecret = apiSecret || '';
    // 只使用传入的基础 URL，不再从环境变量读取
    this.baseUrl = baseUrl || 'https://openapi.test-bit.net';
    // 固定超时时间（毫秒）
    this.timeout = 30000;
    // 保存环境 ID
    this.environmentId = environmentId;
    // 初始化签名管理器
    this.signManager = new SignManager();
    // 初始化价格管理器，传递环境 ID
    this.priceManager = new PriceManager(environmentId);
    
    // 创建 axios 实例
    this.axiosInstance = axios.create({
      baseURL: this.baseUrl,
      timeout: this.timeout,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * 更新环境配置
   * @param {Object} environment - 环境配置对象
   */
  updateEnvironment(environment) {
    this.environment = environment;
    if (environment) {
      this.baseUrl = environment.baseUrl || this.baseUrl;
      this.priceManager.updateEnvironment(environment);
    }
  }

  /**
   * 根据环境 ID 更新环境配置
   * @param {number} environmentId - 环境配置 ID
   */
  async updateEnvironmentById(environmentId) {
    this.environmentId = environmentId;
    await this.priceManager.updateEnvironmentById(environmentId);
  }

  /**
   * 发送 HTTP 请求
   * @param {string} method - HTTP 方法 (GET, POST, PUT, DELETE, PATCH)
   * @param {string} endpoint - API 端点路径
   * @param {object|null} data - 请求体数据
   * @param {object|null} params - 查询参数
   * @param {string} signType - 签名类型 ('openapi' 或 'frontend')
   * @returns {Promise} 响应对象
   */
  async request(method, endpoint, data = null, params = null, signType = 'openapi') {
    const startTime = Date.now();
    // 构建完整的请求 URL
    const url = `${this.baseUrl}${endpoint}`;
    
    // 处理价格计算逻辑
    if (data && data.enablePriceCalc) {
      const { symbol, side } = data;
      if (symbol && side) {
        defaultLogger.info('[价格计算] 开始计算订单价格', { symbol, side });
        const calculatedPrice = await this.priceManager.calculateOrderPrice(symbol, side);
        if (calculatedPrice !== null) {
          // 替换所有嵌套对象中的 {{price}} 变量为计算出的价格
          this._replacePriceVariable(data, calculatedPrice);
          // 同时设置顶层 price 字段（兼容直接使用场景）
          data.price = calculatedPrice;
          defaultLogger.info('[价格计算] 价格计算成功', { symbol, side, price: calculatedPrice });
        } else {
          defaultLogger.warn('[价格计算] 价格计算失败', { symbol, side });
        }
      }
      // 移除 enablePriceCalc 字段，不发送到 API
      delete data.enablePriceCalc;
    }
    
    let signData;
    // 根据请求方法确定签名数据
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method.toUpperCase())) {
      signData = data;
    } else {
      signData = params;
    }

    defaultLogger.debug('准备发送 API 请求', {
      method,
      url,
      signType,
      hasData: !!data,
      hasParams: !!params
    });

    // 生成签名头 - 参数顺序：signType, data, apiSecret, apiKey, method
    const headers = this.signManager.sign(signType, signData, this.apiSecret, this.apiKey, method);
    signerLogger.debug('生成签名头', {
      signType,
      apiKey: this.apiKey ? `${this.apiKey.substring(0, 8)}...` : 'none'
    });

    // 构建请求配置
    const config = {
      method: method,
      url: url,
      headers: headers
    };

    // 根据请求方法添加请求体或查询参数
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method.toUpperCase())) {
      config.data = data;
    } else {
      config.params = params;
    }

    try {
      defaultLogger.info('发送 API 请求', {
        method,
        url,
        signType
      });
      
      // 发送请求
      const response = await this.axiosInstance.request(config);
      const duration = Date.now() - startTime;
      
      defaultLogger.info('API 请求成功', {
        method,
        url,
        status: response.status,
        duration: `${duration}ms`
      });
      
      return response;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      if (error.response) {
        defaultLogger.warn('API 请求返回错误', {
          method,
          url,
          status: error.response.status,
          duration: `${duration}ms`,
          data: error.response.data
        });
        return error.response;
      }
      
      defaultLogger.error('API 请求失败', {
        method,
        url,
        duration: `${duration}ms`,
        error: error.message,
        code: error.code
      });
      
      throw error;
    }
  }

  /**
   * 发送 GET 请求
   * @param {string} endpoint - API 端点路径
   * @param {object|null} params - 查询参数
   * @param {string} signType - 签名类型
   * @returns {Promise} 响应对象
   */
  async get(endpoint, params = null, signType = 'openapi') {
    return this.request('GET', endpoint, null, params, signType);
  }

  /**
   * 发送 POST 请求
   * @param {string} endpoint - API 端点路径
   * @param {object|null} data - 请求体数据
   * @param {string} signType - 签名类型
   * @returns {Promise} 响应对象
   */
  async post(endpoint, data = null, signType = 'openapi') {
    return this.request('POST', endpoint, data, null, signType);
  }

  /**
   * 发送 PUT 请求
   * @param {string} endpoint - API 端点路径
   * @param {object|null} data - 请求体数据
   * @param {string} signType - 签名类型
   * @returns {Promise} 响应对象
   */
  async put(endpoint, data = null, signType = 'openapi') {
    return this.request('PUT', endpoint, data, null, signType);
  }

  /**
   * 发送 DELETE 请求
   * @param {string} endpoint - API 端点路径
   * @param {object|null} data - 请求体数据
   * @param {string} signType - 签名类型
   * @returns {Promise} 响应对象
   */
  async delete(endpoint, data = null, signType = 'openapi') {
    return this.request('DELETE', endpoint, data, null, signType);
  }

  /**
   * 递归替换对象中所有字符串值的 {{price}} 变量
   * @param {Object} obj - 要替换的对象
   * @param {number|string} calculatedPrice - 计算出的价格
   */
  _replacePriceVariable(obj, calculatedPrice) {
    if (!obj || typeof obj !== 'object') return;
    
    for (const key of Object.keys(obj)) {
      const value = obj[key];
      if (typeof value === 'string' && value.includes('{{price}}')) {
        obj[key] = value.replace(/\{\{price\}\}/g, calculatedPrice);
      } else if (typeof value === 'object' && value !== null) {
        this._replacePriceVariable(value, calculatedPrice);
      }
    }
  }

  /**
   * 计算订单价格
   * @param {string} symbol - 交易对符号
   * @param {string} side - 交易方向 (BUY/SELL)
   * @returns {Promise} 计算后的订单价格
   */
  async calculateOrderPrice(symbol, side) {
    return this.priceManager.calculateOrderPrice(symbol, side);
  }
}

// 导出 APIClient 类
module.exports = APIClient;
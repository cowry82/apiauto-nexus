const { URL } = require('url');
const { SignManager } = require('../signers');
const APIClient = require('./APIClient');

/**
 * SpotAPIClient 类
 * 用于处理现货交易的 API 客户端
 * 继承自 APIClient 基类
 */
class SpotAPIClient extends APIClient {
  /**
   * 发送 HTTP 请求
   * @param {string} method - HTTP 方法 (GET, POST, PUT, DELETE)
   * @param {string} endpoint - API 端点路径
   * @param {object|null} data - 请求体数据（用于 POST/PUT/DELETE）
   * @param {object|null} params - 查询参数（用于 GET）
   * @returns {Promise} 响应对象
   */
  async request(method, endpoint, data = null, params = null) {
    // 构建完整的请求 URL
    const url = `${this.baseUrl}${endpoint}`;
    
    let signData;
    let headers;

    // 处理 GET 请求
    if (method.toUpperCase() === 'GET') {
      // 解析 URL 中的查询参数
      const parsedUrl = new URL(url);
      const queryParams = Object.fromEntries(parsedUrl.searchParams.entries());
      
      // 使用查询参数进行签名
      signData = queryParams;
      headers = this.signManager.sign('frontend', signData, this.apiSecret, this.apiKey, method);
      
      const config = {
        method: method,
        url: url,
        headers: headers,
        params: queryParams
      };

      try {
        const response = await this.axiosInstance.request(config);
        return response;
      } catch (error) {
        // 如果有响应，返回响应对象
        if (error.response) {
          return error.response;
        }
        // 否则抛出错误
        throw error;
      }
    } else {
      // 处理非 GET 请求（POST, PUT, DELETE）
      signData = data;
      headers = this.signManager.sign('frontend', signData, this.apiSecret, this.apiKey, method);
      
      const config = {
        method: method,
        url: url,
        data: data,
        headers: headers
      };

      try {
        const response = await this.axiosInstance.request(config);
        return response;
      } catch (error) {
        // 如果有响应，返回响应对象
        if (error.response) {
          return error.response;
        }
        // 否则抛出错误
        throw error;
      }
    }
  }

  /**
   * 发送 GET 请求
   * @param {string} endpoint - API 端点路径
   * @param {object|null} params - 查询参数
   * @returns {Promise} 响应对象
   */
  async get(endpoint, params = null) {
    return this.request('GET', endpoint, null, params);
  }

  /**
   * 发送 POST 请求
   * @param {string} endpoint - API 端点路径
   * @param {object|null} data - 请求体数据
   * @returns {Promise} 响应对象
   */
  async post(endpoint, data = null) {
    return this.request('POST', endpoint, data, null);
  }

  /**
   * 发送 PUT 请求
   * @param {string} endpoint - API 端点路径
   * @param {object|null} data - 请求体数据
   * @returns {Promise} 响应对象
   */
  async put(endpoint, data = null) {
    return this.request('PUT', endpoint, data, null);
  }

  /**
   * 发送 DELETE 请求
   * @param {string} endpoint - API 端点路径
   * @param {object|null} data - 请求体数据
   * @returns {Promise} 响应对象
   */
  async delete(endpoint, data = null) {
    return this.request('DELETE', endpoint, data, null);
  }
}

// 导出 SpotAPIClient 类
module.exports = SpotAPIClient;
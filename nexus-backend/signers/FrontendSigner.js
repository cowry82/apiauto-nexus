const crypto = require('crypto');
const Signer = require('./Signer');

/**
 * FrontendSigner 类 - 前端签名器
 * 用于生成前端接口调用所需的签名头
 * 继承自 Signer 基类
 */
class FrontendSigner extends Signer {
  /**
   * 生成指定长度的随机字符串
   * @param {number} length - 随机字符串长度
   * @returns {string} 生成的随机字符串
   */
  getRandomString(length) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * 递归排序字典的键
   * @param {Object} d - 需要排序的字典
   * @returns {Object} 按键排序后的新字典
   */
  sortDict(d) {
    // 非对象或数组直接返回
    if (typeof d !== 'object' || d === null || Array.isArray(d)) {
      return d;
    }

    const sortedDict = {};
    const keys = Object.keys(d).sort();

    for (const k of keys) {
      const v = d[k];
      // 递归处理嵌套对象
      if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
        sortedDict[k] = this.sortDict(v);
      } else if (Array.isArray(v)) {
        // 处理数组中的对象
        sortedDict[k] = v.map(item => {
          if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
            return this.sortDict(item);
          }
          return item;
        });
      } else {
        sortedDict[k] = v;
      }
    }

    return sortedDict;
  }

  /**
   * 将对象扁平化为点分格式的键值对
   * @param {Object} obj - 需要扁平化的对象
   * @param {string} prefix - 键名前缀
   * @returns {Object} 扁平化后的对象
   */
  flatten(obj, prefix = '') {
    const res = {};

    // 空值处理
    if (obj === null || obj === undefined) {
      return res;
    }

    // 对象类型处理
    if (typeof obj === 'object' && !Array.isArray(obj)) {
      if (Object.keys(obj).length === 0) {
        return res;
      }

      for (const k of Object.keys(obj)) {
        const v = obj[k];
        if (v === null || String(v).trim() === '') {
          continue;
        }

        const key = prefix ? `${prefix}.${k}` : k;

        if (typeof v === 'object' && v !== null) {
          Object.assign(res, this.flatten(v, key));
        } else {
          res[key] = String(v);
        }
      }
    } 
    // 数组类型处理
    else if (Array.isArray(obj)) {
      if (obj.length === 0) {
        return res;
      }

      for (let i = 0; i < obj.length; i++) {
        const v = obj[i];
        if (v === null || String(v).trim() === '') {
          continue;
        }

        const key = prefix ? `${prefix}[${i}]` : `[${i}]`;

        if (typeof v === 'object' && v !== null) {
          Object.assign(res, this.flatten(v, key));
        } else {
          res[key] = String(v);
        }
      }
    } 
    // 基本类型处理
    else {
      if (String(obj).trim()) {
        res[prefix] = String(obj);
      }
    }

    return res;
  }

  /**
   * 将对象转换为排序后的查询字符串
   * @param {Object} obj - 对象
   * @returns {string} 排序后的查询字符串
   */
  toSortedQuery(obj) {
    const sortedItems = Object.entries(obj).sort((a, b) => a[0].localeCompare(b[0]));
    return sortedItems.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  }

  /**
   * 构建待签名字符串
   * @param {string} method - HTTP 方法
   * @param {Object|Array} queryParams - 查询参数
   * @param {Object} body - 请求体
   * @param {string} timestamp - 时间戳
   * @param {string} nonce - 随机数
   * @returns {string} 待签名字符串
   */
  buildSignStr(method, queryParams, body, timestamp, nonce) {
    let queryStr = '';

    // 处理查询参数
    if (queryParams) {
      if (typeof queryParams === 'object' && !Array.isArray(queryParams)) {
        // 对象格式的查询参数
        const validParams = {};
        for (const [key, value] of Object.entries(queryParams)) {
          if (key && value && String(key).trim() && String(value).trim()) {
            validParams[key] = value;
          }
        }

        const sortedItems = Object.entries(validParams).sort((a, b) => a[0].localeCompare(b[0]));
        queryStr = sortedItems
          .map(([k, v]) => `${encodeURIComponent(String(k))}=${encodeURIComponent(String(v))}`)
          .join('&');
      } else if (Array.isArray(queryParams)) {
        // 数组格式的查询参数
        const validParams = [];
        for (const param of queryParams) {
          const key = param.key;
          const value = param.value;
          if (key && value && String(key).trim() && String(value).trim()) {
            validParams.push(param);
          }
        }

        validParams.sort((a, b) => (a.key || '').localeCompare(b.key || ''));

        queryStr = validParams
          .map(p => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
          .join('&');
      }
    }

    // 处理请求体（仅 POST/PUT/PATCH 方法）
    let bodyStr = '';
    if (['POST', 'PUT', 'PATCH'].includes(method.toUpperCase()) && body) {
      const flattened = this.flatten(body);
      bodyStr = this.toSortedQuery(flattened);
    }

    // 组合签名字符串
    const parts = [];
    if (queryStr) {
      parts.push(queryStr);
    }
    if (bodyStr) {
      parts.push(bodyStr);
    }

    const partsStr = parts.join('&');
    const addon = `&timestamp=${timestamp}&nonce=${nonce}`;
    let result = partsStr + addon;

    // 处理特殊情况
    if (result.startsWith('timestamp=')) {
      result = '&' + result;
    }

    if (result === `&timestamp=${timestamp}&nonce=${nonce}`) {
      result = `timestamp=${timestamp}&nonce=${nonce}`;
    } else if (result.startsWith('&')) {
      result = result.substring(1);
    }

    return result;
  }

  /**
   * HMAC-SHA256 签名
   * @param {string} secret - 密钥
   * @param {string} data - 待签名数据
   * @returns {string} 签名值（16 进制字符串）
   */
  hmacSha256(secret, data) {
    const signature = crypto
      .createHmac('sha256', secret)
      .update(data)
      .digest('hex');
    return signature;
  }

  /**
   * 生成签名头
   * @param {Object} data - 请求数据
   * @param {string} apiSecret - API 密钥
   * @param {string} method - HTTP 方法，默认 POST
   * @returns {Object} 包含签名信息的请求头对象
   */
  sign(data, apiSecret, method = 'POST') {
    // 生成时间戳
    const timestamp = String(Date.now());
    // 生成 16 位随机数
    const nonce = this.getRandomString(16);

    let signStr;

    // 根据请求方法构建不同的签名字符串
    if (method.toUpperCase() === 'GET') {
      if (data) {
        // GET 请求：处理查询参数
        const simpleData = {};
        for (const [key, values] of Object.entries(data)) {
          if (values && values.length > 0) {
            simpleData[key] = values[0];
          }
        }

        const sortedItems = Object.entries(simpleData).sort((a, b) => a[0].localeCompare(b[0]));
        const queryStr = sortedItems.map(([k, v]) => `${k}=${v}`).join('&');
        signStr = `${queryStr}&timestamp=${timestamp}&nonce=${nonce}`;
      } else {
        signStr = `&timestamp=${timestamp}&nonce=${nonce}`;
      }
    } else {
      // POST/PUT/DELETE 请求：处理请求体
      if (data) {
        const sortedBody = this.sortDict(data);
        const flatBody = this.flatten(sortedBody);
        const bodyData = Object.entries(flatBody).map(([k, v]) => `${k}=${v}`).join('&');
        signStr = `${bodyData}&timestamp=${timestamp}&nonce=${nonce}`;
      } else {
        signStr = `timestamp=${timestamp}&nonce=${nonce}`;
      }
    }

    // 计算签名
    const signature = this.hmacSha256(apiSecret, signStr);

    // 构建签名头
    const headers = {
      'X-BT-APIKEY': '',        // API Key（由外部填充）
      'X-BT-TS': timestamp,     // 时间戳
      'X-BT-NONCE': nonce,      // 随机数
      'X-BT-SIGN': signature,   // 签名值
      'Content-Type': 'application/json'
    };

    return headers;
  }
}

module.exports = FrontendSigner;
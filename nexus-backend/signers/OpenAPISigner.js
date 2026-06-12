const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const Signer = require('./Signer');

/**
 * OpenAPISigner 类 - OpenAPI 签名器
 * 用于生成 OpenAPI 接口调用所需的签名头
 * 继承自 Signer 基类
 */
class OpenAPISigner extends Signer {
  /**
   * 将对象扁平化为键值对数组，用于签名
   * 递归处理嵌套对象和数组，生成点分格式的键名
   * @param {Object} obj - 需要扁平化的对象
   * @param {string} prefix - 键名前缀
   * @returns {Array} 键值对数组 [[key, value], ...]
   */
  flattenForSign(obj, prefix = '') {
    const buf = [];

    // 空值处理
    if (obj === null || obj === undefined) {
      return buf;
    }

    // 对象类型处理
    if (typeof obj === 'object' && !Array.isArray(obj)) {
      const keys = Object.keys(obj).sort();
      for (const k of keys) {
        const v = obj[k];
        if (v === null || v === '') {
          continue;
        }
        const newKey = prefix ? `${prefix}.${k}` : k;
        buf.push(...this.flattenForSign(v, newKey));
      }
    } 
    // 数组类型处理
    else if (Array.isArray(obj)) {
      for (let idx = 0; idx < obj.length; idx++) {
        const item = obj[idx];
        const newKey = `${prefix}[${idx}]`;
        buf.push(...this.flattenForSign(item, newKey));
      }
    } 
    // 基本类型处理
    else {
      let value = obj;
      if (typeof obj === 'boolean') {
        value = String(obj).toLowerCase();
      } else {
        value = String(obj);
      }
      buf.push([prefix, value]);
    }

    return buf;
  }

  /**
   * 生成签名
   * 使用 HMAC-SHA256 算法生成签名
   * @param {string} ts - 时间戳
   * @param {string} nonce - 随机数
   * @param {Object} bodyDict - 请求体数据
   * @param {string} apiSecret - API 密钥
   * @returns {string} 签名值（16 进制字符串）
   */
  makeSign(ts, nonce, bodyDict, apiSecret) {
    // 扁平化请求体数据
    const pairs = this.flattenForSign(bodyDict);
    // 按键名排序
    pairs.sort((a, b) => a[0].localeCompare(b[0]));
    // 构建查询字符串
    const qs = pairs.map(([k, v]) => `${k}=${v}`).join('&');

    // 构建待签名字符串
    let signStr;
    if (qs) {
      signStr = `${qs}&timestamp=${ts}&nonce=${nonce}`;
    } else {
      signStr = `&timestamp=${ts}&nonce=${nonce}`;
    }

    // 使用 HMAC-SHA256 计算签名
    const signature = crypto
      .createHmac('sha256', apiSecret)
      .update(signStr)
      .digest('hex');

    return signature;
  }

  /**
   * 生成签名头
   * @param {Object} data - 请求体数据
   * @param {string} apiSecret - API 密钥
   * @returns {Object} 包含签名信息的请求头对象
   */
  sign(data, apiSecret) {
    // 生成时间戳
    const ts = String(Date.now());
    // 生成随机数（去除连字符）
    const nonce = uuidv4().replace(/-/g, '');

    const bodyDict = data || {};
    // 计算签名
    const sign = this.makeSign(ts, nonce, bodyDict, apiSecret);

    // 构建签名头
    const headers = {
      'X-BT-APIKEY': '',        // API Key（由外部填充）
      'X-BT-TS': ts,            // 时间戳
      'X-BT-NONCE': nonce,      // 随机数
      'X-BT-SIGN': sign,        // 签名值
      'Content-Type': 'application/json'
    };

    return headers;
  }
}

module.exports = OpenAPISigner;
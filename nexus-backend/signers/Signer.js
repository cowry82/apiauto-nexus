/**
 * 签名器基类
 */
class Signer {
  /**
   * 生成签名
   * @param {Object} data - 请求数据
   * @param {string} apiSecret - API密钥
   * @returns {Object} 包含签名信息的请求头字典
   */
  sign(data, apiSecret) {
    throw new Error('子类必须实现sign方法');
  }
}

module.exports = Signer;
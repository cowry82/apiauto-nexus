const WebSocket = require('ws');
const axios = require('axios');
const path = require('path');
const fs = require('fs');
const Environment = require('../models/Environment');
const { createLogger } = require('../utils/logger');

// 创建价格管理器日志器
const priceLogger = createLogger('price', {
  level: process.env.LOG_LEVEL || 'INFO',
  console: true,
  file: true
});

class PriceManager {
  constructor(environmentId = null) {
    // 初始化时使用默认值，实际 URL 将从数据库获取
    this.wsUrl = 'wss://stream.test-bit.net/endpoint?format=JSON';
    this.exchangeInfoUrl = 'https://api.test-bit.net/asset/public/v1/exchange/info';
    this.environmentId = environmentId;
    
    this.markPriceCache = {};
    this.cacheTimestamp = {};
    this.cacheTTL = 5;
    
    // 如果传入了 environmentId，立即从数据库加载配置
    if (environmentId) {
      this.loadEnvironmentFromDatabase(environmentId);
    }
  }

  /**
   * 从数据库加载环境配置
   * @param {number} environmentId - 环境配置 ID
   */
  async loadEnvironmentFromDatabase(environmentId) {
    try {
      const environment = await Environment.findByPk(environmentId);
      if (environment) {
        this.wsUrl = environment.wsUrl || this.wsUrl;
        this.exchangeInfoUrl = environment.exchangeInfoUrl || this.exchangeInfoUrl;
        priceLogger.info(`环境配置已加载`, { 
          id: environmentId, 
          wsUrl: this.wsUrl, 
          exchangeInfoUrl: this.exchangeInfoUrl 
        });
      } else {
        priceLogger.warn(`环境配置不存在`, { id: environmentId });
      }
    } catch (error) {
      priceLogger.error(`加载环境配置失败`, { error: error.message });
    }
  }

  /**
   * 更新环境配置
   * @param {Object} environment - 环境配置对象
   */
  updateEnvironment(environment) {
    if (environment) {
      this.wsUrl = environment.wsUrl || this.wsUrl;
      this.exchangeInfoUrl = environment.exchangeInfoUrl || this.exchangeInfoUrl;
    }
  }

  /**
   * 根据环境 ID 更新环境配置
   * @param {number} environmentId - 环境配置 ID
   */
  async updateEnvironmentById(environmentId) {
    this.environmentId = environmentId;
    await this.loadEnvironmentFromDatabase(environmentId);
  }

  async getMarkPrice(symbol, timeout = 5) {
    const currentTime = Date.now() / 1000;
    if (symbol in this.markPriceCache) {
      const cacheTime = this.cacheTimestamp[symbol] || 0;
      if (currentTime - cacheTime < this.cacheTTL) {
        priceLogger.info(`从缓存获取标记价格`, { symbol, price: this.markPriceCache[symbol] });
        return this.markPriceCache[symbol];
      }
    }

    return new Promise((resolve, reject) => {
      let markPrice = null;
      let ws = null;
      let timeoutId = null;
      const startTime = Date.now() / 1000;

      const cleanup = () => {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
        if (ws) {
          ws.close();
        }
      };

      const onMessage = (message) => {
        try {
          const data = JSON.parse(message);
          if (data.e === 'f_markPrice' && data.s === symbol) {
            markPrice = parseFloat(data.p || 0);
            priceLogger.info(`获取到标记价格`, { symbol, price: markPrice });
            cleanup();
            resolve(markPrice);
          }
        } catch (error) {
          priceLogger.error(`WebSocket 消息解析失败`, { error: error.message });
        }
      };

      const onError = (error) => {
        priceLogger.error(`WebSocket 错误`, { error: error.message });
        cleanup();
        reject(error);
      };

      const onClose = () => {
        if (markPrice === null) {
          priceLogger.error(`WebSocket 连接关闭，未获取到标记价格`, { symbol });
          cleanup();
          reject(new Error('WebSocket 连接关闭，未获取到标记价格'));
        }
      };

      const onOpen = () => {
        priceLogger.info(`WebSocket 连接已建立，订阅标记价格`, { symbol });
        
        const subscribeParams = [
          `f_markPrice@${symbol}`
        ];

        const subscribeMessage = {
          method: 'SUBSCRIBE',
          params: subscribeParams,
          id: 1
        };

        ws.send(JSON.stringify(subscribeMessage));
      };

      try {
        ws = new WebSocket(this.wsUrl, {
          rejectUnauthorized: false
        });

        ws.on('open', onOpen);
        ws.on('message', onMessage);
        ws.on('error', onError);
        ws.on('close', onClose);

        timeoutId = setTimeout(() => {
          priceLogger.error(`获取标记价格超时`, { symbol, timeout });
          cleanup();
          reject(new Error('获取标记价格超时'));
        }, timeout * 1000);

      } catch (error) {
        priceLogger.error(`WebSocket 连接失败`, { error: error.message });
        cleanup();
        reject(error);
      }
    }).then(markPrice => {
      if (markPrice !== null) {
        this.markPriceCache[symbol] = markPrice;
        this.cacheTimestamp[symbol] = Date.now() / 1000;
      }
      return markPrice;
    }).catch(error => {
      priceLogger.error(`获取标记价格失败`, { symbol, error: error.message });
      return null;
    });
  }

  async getPriceLimitRate(symbol) {
    try {
      const response = await axios.get(this.exchangeInfoUrl, {
        headers: {
          'accept': '*/*',
          'accept-language': 'en',
          'client-type': 'pc',
          'content-type': 'application/json',
          'origin': 'https://www.test-bit.net',
          'referer': 'https://www.test-bit.net/',
          'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36'
        },
        timeout: 10000
      });

      if (response.status === 200) {
        const data = response.data;
        if (data.code === '0' && data.data) {
          const contractSymbols = data.data.contractSymbols || [];
          for (const contract of contractSymbols) {
            if (contract.symbolId === symbol) {
              const priceLimitRate = parseFloat(contract.priceLimitRate || 0);
              priceLogger.info(`获取价格限制率`, { symbol, rate: priceLimitRate });
              return priceLimitRate;
            }
          }
        }
      } else {
        priceLogger.error(`获取价格限制率失败`, { status: response.status });
      }
    } catch (error) {
      priceLogger.error(`获取价格限制率异常`, { error: error.message });
    }
    return null;
  }

  async calculateOrderPrice(symbol, side) {
    priceLogger.info(`开始计算订单价格`, { symbol, side });
    
    const markPrice = await this.getMarkPrice(symbol);
    if (markPrice === null) {
      priceLogger.error(`获取标记价格失败，无法计算订单价格`, { symbol, side });
      return null;
    }

    let priceLimitRate = await this.getPriceLimitRate(symbol);
    if (priceLimitRate === null) {
      priceLogger.warn(`获取价格限制率失败，使用默认值 0.02`, { symbol });
      priceLimitRate = 0.02;
    }

    let orderPrice;
    if (side.toUpperCase() === 'BUY') {
      orderPrice = markPrice * (1 - priceLimitRate);
      priceLogger.info(`买单价格计算`, { markPrice, rate: priceLimitRate, orderPrice });
    } else {
      orderPrice = markPrice * (1 + priceLimitRate);
      priceLogger.info(`卖单价格计算`, { markPrice, rate: priceLimitRate, orderPrice });
    }

    const finalPrice = Math.round(orderPrice * 10) / 10;
    priceLogger.info(`订单价格计算完成`, { symbol, side, finalPrice });
    return finalPrice;
  }

  clearCache(symbol = null) {
    if (symbol) {
      delete this.markPriceCache[symbol];
      delete this.cacheTimestamp[symbol];
      priceLogger.info(`清除标记价格缓存`, { symbol });
    } else {
      this.markPriceCache = {};
      this.cacheTimestamp = {};
      priceLogger.info(`清除所有标记价格缓存`);
    }
  }

  getCacheStatus() {
    const symbols = Object.keys(this.markPriceCache);
    const currentTime = Date.now() / 1000;
    
    const cacheInfo = symbols.map(symbol => {
      const cacheTime = this.cacheTimestamp[symbol] || 0;
      const age = currentTime - cacheTime;
      const isValid = age < this.cacheTTL;
      
      return {
        symbol,
        price: this.markPriceCache[symbol],
        age: age.toFixed(2),
        valid: isValid
      };
    });

    return {
      total: symbols.length,
      ttl: this.cacheTTL,
      items: cacheInfo
    };
  }
}

module.exports = PriceManager;

const axios = require('axios');

/**
 * LarkNotifier 类 - 飞书通知器
 * 用于发送飞书机器人消息，支持测试报告、文本消息、富文本消息等不同类型的消息
 */
class LarkNotifier {
  /**
   * 构造函数
   * @param {string} webhook - 飞书机器人的 webhook 地址
   * @param {string} reportUrl - 测试报告访问地址
   */
  constructor(webhook, reportUrl) {
    this.webhook = webhook;        // 飞书机器人 webhook 地址
    this.reportUrl = reportUrl;    // 测试报告访问地址
  }

  /**
   * 发送测试报告消息
   * @param {string} reportType - 报告类型（如：'每日'、'每周'等）
   * @param {number} totalCount - 总测试数
   * @param {number} passedCount - 通过测试数
   * @param {Array} failedTests - 失败测试列表
   * @returns {Promise<Object>} 飞书 API 响应数据
   */
  async sendReport(reportType, totalCount, passedCount, failedTests) {
    // 检查是否配置了 webhook
    if (!this.webhook) {
      console.log('Lark webhook 未配置，跳过消息发送');
      return;
    }

    // 计算通过率
    const passRate = totalCount > 0 ? (passedCount / totalCount * 100) : 0;

    // 获取当前日期字符串
    const dateStr = new Date().toISOString().split('T')[0];

    // 构建失败测试详情
    const failedDetails = [];
    for (const test of failedTests) {
      failedDetails.push(`- 接口名称：${test.name}\n  详细信息：${test.info}\n  断言结果：${test.assertion}`);
    }

    // 构建消息主体内容
    let message = `- 总共接口：${totalCount}个，通过率：${passRate.toFixed(2)}%\n\n`;

    // 如果有失败的测试，添加失败详情
    if (failedTests.length > 0) {
      message += '**以下接口失败：**\n\n';
      message += failedDetails.join('\n');
      message += '\n\n';
    }

    // 添加详细报告链接（如果配置了报告地址）
    if (this.reportUrl) {
      message += `**详细报告：** [测试报告](${this.reportUrl})`;
    }

    // 设置请求头
    const headers = {
      'Content-Type': 'application/json'
    };

    // 构建飞书卡片消息结构
    const data = {
      msg_type: 'interactive',
      card: {
        header: {
          template: 'green',
          title: {
            tag: 'plain_text',
            content: `${reportType}巡检报告 - 日期：${dateStr}`
          }
        },
        config: {
          wide_screen_mode: true
        },
        elements: [
          {
            tag: 'markdown',
            content: message
          }
        ]
      }
    };

    try {
      // 发送 POST 请求到飞书 webhook
      const response = await axios.post(this.webhook, data, {
        headers,
        timeout: 10000
      });
      console.log(`Lark 消息发送成功：${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error) {
      console.error(`Lark 消息发送失败：${error.message}`);
      throw error;
    }
  }

  /**
   * 发送纯文本消息
   * @param {string} content - 消息内容
   * @returns {Promise<Object>} 飞书 API 响应数据
   */
  async sendTextMessage(content) {
    // 检查是否配置了 webhook
    if (!this.webhook) {
      console.log('Lark webhook 未配置，跳过消息发送');
      return;
    }

    // 设置请求头
    const headers = {
      'Content-Type': 'application/json'
    };

    // 构建文本消息结构
    const data = {
      msg_type: 'text',
      content: {
        text: content
      }
    };

    try {
      // 发送 POST 请求到飞书 webhook
      const response = await axios.post(this.webhook, data, {
        headers,
        timeout: 10000
      });
      console.log(`Lark 文本消息发送成功：${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error) {
      console.error(`Lark 文本消息发送失败：${error.message}`);
      throw error;
    }
  }

  /**
   * 发送富文本消息
   * @param {string} title - 消息标题
   * @param {Object} elements - 消息元素数组
   * @returns {Promise<Object>} 飞书 API 响应数据
   */
  async sendRichMessage(title, elements) {
    // 检查是否配置了 webhook
    if (!this.webhook) {
      console.log('Lark webhook 未配置，跳过消息发送');
      return;
    }

    // 设置请求头
    const headers = {
      'Content-Type': 'application/json'
    };

    // 构建富文本消息结构
    const data = {
      msg_type: 'interactive',
      card: {
        header: {
          template: 'blue',
          title: {
            tag: 'plain_text',
            content: title
          }
        },
        config: {
          wide_screen_mode: true
        },
        elements: elements
      }
    };

    try {
      // 发送 POST 请求到飞书 webhook
      const response = await axios.post(this.webhook, data, {
        headers,
        timeout: 10000
      });
      console.log(`Lark 富文本消息发送成功：${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error) {
      console.error(`Lark 富文本消息发送失败：${error.message}`);
      throw error;
    }
  }

  /**
   * 发送警告消息
   * @param {string} title - 消息标题
   * @param {string} content - 消息内容
   * @returns {Promise<Object>} 飞书 API 响应数据
   */
  async sendWarningMessage(title, content) {
    // 检查是否配置了 webhook
    if (!this.webhook) {
      console.log('Lark webhook 未配置，跳过消息发送');
      return;
    }

    // 设置请求头
    const headers = {
      'Content-Type': 'application/json'
    };

    // 构建警告消息结构，使用红色模板表示警告
    const data = {
      msg_type: 'interactive',
      card: {
        header: {
          template: 'red',
          title: {
            tag: 'plain_text',
            content: title
          }
        },
        config: {
          wide_screen_mode: true
        },
        elements: [
          {
            tag: 'markdown',
            content: content
          }
        ]
      }
    };

    try {
      // 发送 POST 请求到飞书 webhook
      const response = await axios.post(this.webhook, data, {
        headers,
        timeout: 10000
      });
      console.log(`Lark 警告消息发送成功：${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error) {
      console.error(`Lark 警告消息发送失败：${error.message}`);
      throw error;
    }
  }
}

module.exports = LarkNotifier;
const express = require('express');
const router = express.Router();
const TestTaskController = require('../controllers/TestTaskController');

/**
 * @api {post} /api/test-tasks 创建测试任务
 * @apiName CreateTestTask
 * @apiGroup TestTask
 */
router.post('/', TestTaskController.createTestTask);

/**
 * @api {get} /api/test-tasks 获取所有测试任务
 * @apiName GetAllTestTasks
 * @apiGroup TestTask
 * @apiQuery {String} [name] 任务名称（模糊搜索）
 * @apiQuery {Number} [page=1] 页码
 * @apiQuery {Number} [pageSize=10] 每页数量
 */
router.get('/', TestTaskController.getAllTestTasks);

/**
 * @api {get} /api/test-tasks/:id 获取单个测试任务详情
 * @apiName GetTestTask
 * @apiGroup TestTask
 * @apiParam {Number} id 测试任务 ID
 */
router.get('/:id', TestTaskController.getTestTask);

/**
 * @api {put} /api/test-tasks/:id 更新测试任务
 * @apiName UpdateTestTask
 * @apiGroup TestTask
 * @apiParam {Number} id 测试任务 ID
 */
router.put('/:id', TestTaskController.updateTestTask);

/**
 * @api {delete} /api/test-tasks/:id 删除测试任务
 * @apiName DeleteTestTask
 * @apiGroup TestTask
 * @apiParam {Number} id 测试任务 ID
 */
router.delete('/:id', TestTaskController.deleteTestTask);

module.exports = router;

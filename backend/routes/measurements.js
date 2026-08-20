const express = require('express');
const { createCrudController } = require('../controllers/crudController');
const service = require('../services/measurementService');

const router = express.Router();
const controller = createCrudController(service);

router.get('/', controller.list);
router.get('/:id', controller.getOne);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

module.exports = router;

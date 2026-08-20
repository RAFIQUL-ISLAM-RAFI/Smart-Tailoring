const orderService = require('../services/orderService');

async function list(req, res, next) {
  try {
    const { search, status } = req.query;
    const data = await orderService.getAll({ search, status });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const data = await orderService.getById(Number(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = await orderService.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const data = await orderService.updateStatus(Number(req.params.id), req.body.status_id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await orderService.remove(Number(req.params.id));
    res.json({ success: true, message: 'Order deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getOne, create, updateStatus, remove };

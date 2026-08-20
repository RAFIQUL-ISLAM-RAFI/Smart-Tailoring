function createCrudController(service) {
  async function list(req, res, next) {
    try {
      const { search } = req.query;
      const data = await service.getAll({ search });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async function getOne(req, res, next) {
    try {
      const data = await service.getById(Number(req.params.id));
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async function create(req, res, next) {
    try {
      const data = await service.create(req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async function update(req, res, next) {
    try {
      const data = await service.update(Number(req.params.id), req.body);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  async function remove(req, res, next) {
    try {
      await service.remove(Number(req.params.id));
      res.json({ success: true, message: 'Record deleted successfully.' });
    } catch (err) {
      next(err);
    }
  }

  return { list, getOne, create, update, remove };
}

module.exports = { createCrudController };

const { parsePagination, buildPaginationMeta } = require('../utils/helpers');

class BaseRepository {
  constructor(model) {
    this.model = model;
  }

  async findById(id, { populate = '', select = '' } = {}) {
    let query = this.model.findById(id);
    if (select) query = query.select(select);
    if (populate) query = query.populate(populate);
    const doc = await query.exec();
    return doc ? doc.toJSON() : null;
  }

  async findOne(filter = {}, { populate = '', select = '' } = {}) {
    let query = this.model.findOne(filter);
    if (select) query = query.select(select);
    if (populate) query = query.populate(populate);
    const doc = await query.exec();
    return doc ? doc.toJSON() : null;
  }

  async findAll(filter = {}, { sort = { createdAt: -1 }, populate = '', limit = 0 } = {}) {
    let query = this.model.find(filter).sort(sort);
    if (populate) query = query.populate(populate);
    if (limit > 0) query = query.limit(limit);
    const docs = await query.exec();
    return docs.map((d) => d.toJSON());
  }

  async findPaginated(filter = {}, queryParams = {}, { sort = { createdAt: -1 }, populate = '' } = {}) {
    const { page, limit, skip } = parsePagination(queryParams);
    let query = this.model.find(filter).sort(sort).skip(skip).limit(limit);
    if (populate) query = query.populate(populate);

    const [docs, total] = await Promise.all([
      query.exec(),
      this.model.countDocuments(filter),
    ]);

    return {
      items: docs.map((d) => d.toJSON()),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async create(payload) {
    const doc = await this.model.create(payload);
    return doc.toJSON();
  }

  async updateById(id, updates, { populate = '' } = {}) {
    let query = this.model.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (populate) query = query.populate(populate);
    const doc = await query.exec();
    return doc ? doc.toJSON() : null;
  }

  async deleteById(id) {
    const doc = await this.model.findByIdAndDelete(id);
    return doc ? doc.toJSON() : null;
  }

  async count(filter = {}) {
    return this.model.countDocuments(filter);
  }

  async aggregate(pipeline = []) {
    return this.model.aggregate(pipeline);
  }
}

module.exports = BaseRepository;

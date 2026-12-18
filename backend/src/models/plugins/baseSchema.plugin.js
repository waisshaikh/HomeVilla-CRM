/**
 * Shared Mongoose schema plugin for PostgreSQL-friendly JSON normalization.
 * Maps _id -> id (string) and removes internal Mongoose __v metadata.
 */
function baseSchemaPlugin(schema) {
  schema.set('timestamps', true);

  const transform = (_doc, ret) => {
    if (ret._id) {
      ret.id = String(ret._id);
      delete ret._id;
    }
    delete ret.__v;
    return ret;
  };

  schema.set('toJSON', { virtuals: true, transform });
  schema.set('toObject', { virtuals: true, transform });
}

module.exports = baseSchemaPlugin;

// One shared toJSON transform: expose `id`, hide `_id` and `__v`.
export const toJSONOptions = {
  virtuals: false,
  versionKey: false,
  transform(doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
};

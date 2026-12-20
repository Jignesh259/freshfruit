import { Schema, model, models } from 'mongoose';

const auditLogSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    actorEmail: String,
    action: { type: String, required: true, index: true }, // admin.login.success, admin.otp.fail, product.update, order.status, settings.update ...
    entity: String,                                         // 'Product' | 'Order' | 'DeliverySettings' ...
    entityId: String,
    meta: Schema.Types.Mixed,                               // before/after diff
    ip: String,
    userAgent: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
auditLogSchema.index({ createdAt: -1 });

export default models.AuditLog || model('AuditLog', auditLogSchema);

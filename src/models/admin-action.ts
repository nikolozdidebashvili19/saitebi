import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { ADMIN_ACTIONS } from "@/lib/domain";

const changeSchema = new Schema(
  { field: { type: String, required: true }, from: { type: String, default: "" }, to: { type: String, default: "" } },
  { _id: false },
);

/** Audit log: who changed what in the admin area. */
const adminActionSchema = new Schema(
  {
    /** Null when the action was taken from the command line. */
    adminId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    action: { type: String, enum: ADMIN_ACTIONS, required: true },
    targetId: { type: Schema.Types.ObjectId, default: null },
    /** Name of the target at the time, so the log stays readable after it is deleted. */
    targetLabel: { type: String, maxlength: 254, default: "" },
    changes: { type: [changeSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

adminActionSchema.index({ createdAt: -1 });

export type AdminActionDoc = InferSchemaType<typeof adminActionSchema>;

export const AdminAction: Model<AdminActionDoc> = models.AdminAction ?? model("AdminAction", adminActionSchema);

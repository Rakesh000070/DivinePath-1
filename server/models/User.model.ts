import mongoose, { Schema, type HydratedDocument, type Model } from 'mongoose';

export type UserRole = 'traveler' | 'admin';

export interface IUser {
  email: string;
  passwordHash: string;
  fullName: string;
  role: UserRole;
  homeCity?: string;
  preferredCurrency: 'INR';
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<IUser>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [160, 'Email must be 160 characters or fewer'],
      match: [EMAIL_PATTERN, 'Provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      minlength: [20, 'Password hash must be properly hashed'],
      select: false,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name must be 100 characters or fewer'],
    },
    role: {
      type: String,
      enum: {
        values: ['traveler', 'admin'],
        message: 'Role must be traveler or admin',
      },
      default: 'traveler',
    },
    homeCity: {
      type: String,
      trim: true,
      maxlength: [80, 'Home city must be 80 characters or fewer'],
    },
    preferredCurrency: {
      type: String,
      enum: ['INR'],
      default: 'INR',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.passwordHash;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ createdAt: -1 });

export const UserModel: Model<IUser> =
  (mongoose.models.User as Model<IUser> | undefined) ??
  mongoose.model<IUser>('User', userSchema);

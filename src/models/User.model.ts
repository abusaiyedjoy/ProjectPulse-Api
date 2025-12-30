import mongoose, { Schema, Document, Model } from 'mongoose';
import { UserRole } from '../config/constants';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  department?: string;
  position?: string;
  company?: string;
  avatar?: string;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false, // Don't return password by default
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      required: [true, 'User role is required'],
      default: UserRole.EMPLOYEE,
    },
    phone: {
      type: String,
      trim: true,
      match: [/^\+?[\d\s-()]+$/, 'Please provide a valid phone number'],
    },
    department: {
      type: String,
      trim: true,
      maxlength: [100, 'Department name cannot exceed 100 characters'],
    },
    position: {
      type: String,
      trim: true,
      maxlength: [100, 'Position cannot exceed 100 characters'],
    },
    company: {
      type: String,
      trim: true,
      maxlength: [100, 'Company name cannot exceed 100 characters'],
    },
    avatar: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
    },
  }
);

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ createdAt: -1 });

// Virtual for projects (if needed)
userSchema.virtual('projects', {
  ref: 'Project',
  localField: '_id',
  foreignField: 'employeeIds',
});

// Method to check if user can be deleted
userSchema.methods.canBeDeleted = async function (): Promise<boolean> {
  const Project = mongoose.model('Project');
  const assignedProjects = await Project.countDocuments({
    $or: [
      { clientId: this._id },
      { employeeIds: this._id },
    ],
    status: { $ne: 'completed' },
  });
  
  return assignedProjects === 0;
};

// Static method to find users by role
userSchema.statics.findByRole = function (role: UserRole) {
  return this.find({ role, isActive: true });
};

// Static method to find available employees
userSchema.statics.findAvailableEmployees = function () {
  return this.find({ 
    role: UserRole.EMPLOYEE, 
    isActive: true 
  }).select('name email department position');
};

const User: Model<IUser> = mongoose.model<IUser>('User', userSchema);

export default User;
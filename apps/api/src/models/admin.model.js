import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  actorName: { type: String, default: 'Super Admin' },
  actorRole: { type: String, default: 'SUPER_ADMIN' },
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', default: null },
  action: { type: String, required: true },
  moduleName: { type: String, default: 'Platform', index: true },
  description: { type: String, default: '' },
  targetType: { type: String, required: true },
  targetId: { type: String, required: true },
  ipAddress: { type: String, default: '127.0.0.1' },
  deviceInfo: { type: String, default: 'Admin Portal' },
  previousValue: { type: mongoose.Schema.Types.Mixed, default: null },
  updatedValue: { type: mongoose.Schema.Types.Mixed, default: null },
  metadata: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

// Audit logs are immutable: reject updates/deletes at Mongoose layer as defense-in-depth.
auditLogSchema.pre(['updateOne', 'findOneAndUpdate', 'deleteOne', 'findOneAndDelete', 'deleteMany'], function () {
  throw new Error('AuditLog records are immutable and cannot be modified or deleted.');
});

const platformPlanSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  monthlyPrice: { type: Number, required: true },
  yearlyPrice: { type: Number, required: true },
  trialDays: { type: Number, default: 14 },
  maxBranches: { type: Number, default: 1 },
  userLimit: { type: Number, default: 5 },
  maxOrders: { type: Number, default: 1000 },
  menuLimit: { type: Number, default: 100 },
  storageLimitMb: { type: Number, default: 500 },
  supportLevel: { type: String, enum: ['Standard Email', 'Priority Chat & Email', '24x7 Dedicated SLA'], default: 'Standard Email' },
  unlimited: { type: Boolean, default: false },
  discount: { type: Number, default: 0 },
  discountType: { type: String, enum: ['%', '₹'], default: '%' },
  discountEnds: { type: String, default: '' },
  mostPopular: { type: Boolean, default: false },
  visible: { type: Boolean, default: true },
  isArchived: { type: Boolean, default: false },
  features: [{ type: String }],
}, { timestamps: true });

const subscriptionSchema = new mongoose.Schema({
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', default: null, index: true },
  restaurantName: { type: String, required: true },
  ownerName: { type: String, default: '' },
  ownerEmail: { type: String, default: '' },
  planId: { type: mongoose.Schema.Types.ObjectId, ref: 'PlatformPlan', default: null },
  planName: { type: String, required: true },
  billingCycle: { type: String, enum: ['Monthly', 'Yearly', 'Trial'], default: 'Trial' },
  status: {
    type: String,
    enum: ['Trial', 'Active', 'Expiring Soon', 'Expired', 'Converted', 'Cancelled'],
    default: 'Trial',
    index: true,
  },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date, required: true },
  amountPaise: { type: Number, default: 0 },
  discountPercent: { type: Number, default: 0 },
  featureLimits: {
    maxBranches: { type: Number, default: 2 },
    maxStaff: { type: Number, default: 15 },
    maxOrders: { type: Number, default: 1000 },
  },
  extensionRequests: [{
    requestedDays: Number,
    reason: String,
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    requestedAt: { type: Date, default: Date.now },
  }],
  remindersSent: { type: Number, default: 0 },
  isExtended: { type: Boolean, default: false },
  extendedDays: { type: Number, default: 0 },
  notes: { type: String, default: '' },
}, { timestamps: true });

const platformPaymentSchema = new mongoose.Schema({
  transactionId: { type: String, required: true, unique: true },
  invoiceNumber: { type: String, required: true },
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', default: null, index: true },
  restaurantName: { type: String, required: true },
  ownerName: { type: String, default: '' },
  ownerEmail: { type: String, default: '' },
  planName: { type: String, required: true },
  billingCycle: { type: String, enum: ['Monthly', 'Yearly'], default: 'Monthly' },
  amountPaise: { type: Number, required: true },
  gstPaise: { type: Number, default: 0 },
  method: { type: String, default: 'Razorpay UPI' },
  status: {
    type: String,
    enum: ['Paid', 'Pending', 'Failed', 'Refunded', 'Cancelled', 'Partial', 'Manual'],
    default: 'Pending',
    index: true,
  },
  gatewayVerified: { type: Boolean, default: false },
  gatewayRef: { type: String, default: '' },
  isRecurring: { type: Boolean, default: true },
  paidAmountPaise: { type: Number, default: 0 },
  refundReason: { type: String, default: '' },
  receiptSentAt: { type: Date, default: null },
  paidAt: { type: Date, default: Date.now },
}, { timestamps: true });

const supportTicketSchema = new mongoose.Schema({
  ticketNumber: { type: String, required: true, unique: true },
  restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', default: null, index: true },
  restaurantName: { type: String, required: true },
  ownerName: { type: String, default: '' },
  ownerEmail: { type: String, default: '' },
  category: { type: String, enum: ['Billing', 'QR & Menu', 'KDS / Orders', 'Branches & Limits', 'Integrations', 'Account', 'Other'], default: 'Other' },
  subject: { type: String, required: true },
  description: { type: String, default: '' },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium', index: true },
  status: { type: String, enum: ['New', 'Open', 'In Progress', 'Waiting for Customer', 'Resolved', 'Closed'], default: 'New', index: true },
  assignedAgent: { type: String, default: 'Unassigned' },
  slaHours: { type: Number, default: 24 },
  firstResponseAt: { type: Date, default: null },
  resolvedAt: { type: Date, default: null },
  messages: [{
    from: { type: String, required: true },
    text: { type: String, required: true },
    isInternal: { type: Boolean, default: false },
    attachmentName: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

const supportFaqSchema = new mongoose.Schema({
  category: { type: String, required: true },
  question: { type: String, required: true },
  answer: { type: String, required: true },
  isSavedResponse: { type: Boolean, default: false },
}, { timestamps: true });

const platformIntegrationSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  category: { type: String, enum: ['Payment', 'Communication', 'Maps & Analytics', 'Storage & Accounting', 'Delivery'], required: true },
  mode: { type: String, enum: ['Test', 'Live'], default: 'Test' },
  enabled: { type: Boolean, default: false },
  status: { type: String, enum: ['Connected', 'Disconnected', 'Error'], default: 'Disconnected' },
  apiKeyEncrypted: { type: String, default: '' },
  apiKeyMasked: { type: String, default: '' },
  webhookUrl: { type: String, default: '' },
  configJson: { type: mongoose.Schema.Types.Mixed, default: {} },
  usageCount: { type: Number, default: 0 },
  lastTestedAt: { type: Date, default: null },
  errorLogs: [{ message: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true });

const marketplaceAppSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String, default: '' },
  logo: { type: String, default: 'AP' },
  version: { type: String, default: 'v1.0.0' },
  compatibility: { type: String, default: 'RMS v2.4+' },
  pricePaise: { type: Number, default: 0 },
  isFree: { type: Boolean, default: true },
  featured: { type: Boolean, default: false },
  popular: { type: Boolean, default: false },
  isPublished: { type: Boolean, default: true },
  status: { type: String, enum: ['Live', 'Enabled', 'Disabled'], default: 'Enabled' },
  installsCount: { type: Number, default: 0 },
  activeUsers: { type: Number, default: 0 },
  screenshots: [{ type: String }],
}, { timestamps: true });

const platformTeamMemberSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  phone: { type: String, default: '' },
  department: { type: String, default: 'Operations' },
  role: { type: String, required: true },
  permissions: [{ type: String }],
  isActive: { type: Boolean, default: true },
  isArchived: { type: Boolean, default: false },
  status: { type: String, enum: ['Active', 'Invited', 'Archived'], default: 'Active' },
  mfaEnabled: { type: Boolean, default: true },
  twoFactorMethod: { type: String, default: 'Email' },
  hasBackupCodes: { type: Boolean, default: true },
  invitedAt: { type: Date, default: null },
  attendanceStatus: { type: String, enum: ['Present', 'Remote', 'On Leave', 'Offline'], default: 'Present' },
  tasksAssigned: [{ title: String, status: { type: String, default: 'Open' }, due: String }],
  performanceScore: { type: Number, default: 95 },
  lastLoginAt: { type: Date, default: Date.now },
}, { timestamps: true });

const contactInquirySchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, default: '' },
  restaurantName: { type: String, default: '' },
  subject: { type: String, default: 'General Inquiry' },
  message: { type: String, required: true },
  status: { type: String, enum: ['New', 'Pending', 'In Progress', 'Responded', 'Closed'], default: 'New', index: true },
  assignedTo: { type: String, default: 'Unassigned' },
  internalNotes: [{ note: String, by: String, at: { type: Date, default: Date.now } }],
  replies: [{ text: String, by: String, sentAt: { type: Date, default: Date.now } }],
  followUpDate: { type: String, default: '' },
}, { timestamps: true });

const platformFeedbackSchema = new mongoose.Schema({
  userName: { type: String, required: true },
  email: { type: String, default: '' },
  restaurantName: { type: String, default: 'Independent' },
  category: { type: String, enum: ['Positive', 'Negative', 'Bug Report', 'Feature Request', 'Improvement'], default: 'Feature Request', index: true },
  rating: { type: Number, min: 1, max: 5, default: 5 },
  comment: { type: String, required: true },
  attachmentName: { type: String, default: '' },
  status: { type: String, enum: ['New', 'Reviewed', 'Resolved', 'Archived'], default: 'New', index: true },
  assignedTo: { type: String, default: 'Unassigned' },
  reply: { type: String, default: '' },
  convertedTicketId: { type: String, default: '' },
}, { timestamps: true });

const platformSettingSchema = new mongoose.Schema({
  key: { type: String, default: 'global', unique: true },
  cuisines: [{ type: String }],
  categories: [{ type: String }],
  maintenanceMode: { type: Boolean, default: false },
  platformNotice: { type: String, default: '' },
  defaultTrialDays: { type: Number, default: 14 },
  gstPercent: { type: Number, default: 18 },
  supportEmail: { type: String, default: 'support@apnarestaurant.in' },
  razorpayGatewayEnabled: { type: Boolean, default: true },
  stripeGatewayEnabled: { type: Boolean, default: true },
  upiGatewayEnabled: { type: Boolean, default: true },
  featureMatrix: [{
    key: { type: String, required: true },
    name: { type: String, required: true },
    plans: { type: mongoose.Schema.Types.Mixed, default: {} },
  }],
  trialPackageConfig: {
    durationDays: { type: Number, default: 14 },
    maxUsers: { type: Number, default: 5 },
    graceDays: { type: Number, default: 7 },
    modules: [{ type: String }],
  },
}, { timestamps: true });

const platformCouponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  discountValue: { type: Number, required: true },
  discountType: { type: String, enum: ['₹', '%'], default: '₹' },
  plansLabel: { type: String, default: 'All plans' },
  applicablePlans: [{ type: String }],
  validTill: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  usageCount: { type: Number, default: 0 },
}, { timestamps: true });

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export const PlatformPlan = mongoose.model('PlatformPlan', platformPlanSchema);
export const Subscription = mongoose.model('Subscription', subscriptionSchema);
export const PlatformPayment = mongoose.model('PlatformPayment', platformPaymentSchema);
export const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);
export const SupportFaq = mongoose.model('SupportFaq', supportFaqSchema);
export const PlatformIntegration = mongoose.model('PlatformIntegration', platformIntegrationSchema);
export const MarketplaceApp = mongoose.model('MarketplaceApp', marketplaceAppSchema);
export const PlatformTeamMember = mongoose.model('PlatformTeamMember', platformTeamMemberSchema);
export const ContactInquiry = mongoose.model('ContactInquiry', contactInquirySchema);
export const PlatformFeedback = mongoose.model('PlatformFeedback', platformFeedbackSchema);
export const PlatformSetting = mongoose.model('PlatformSetting', platformSettingSchema);
export const PlatformCoupon = mongoose.model('PlatformCoupon', platformCouponSchema);

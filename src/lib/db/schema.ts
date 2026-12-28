import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  bigint,
  pgEnum,
  uuid,
  numeric,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ─── Enums ──────────────────────────────────────────────────────────────────
export const userRoleEnum = pgEnum("user_role", ["ADMIN", "CUSTOMER"]);
export const orderStatusEnum = pgEnum("order_status", [
  "PENDING",
  "COMPLETED",
  "REFUNDED",
  "FAILED",
]);
export const gatewayEnum = pgEnum("payment_gateway", [
  "LEMONSQUEEZY",
  "FLUTTERWAVE",
]);
export const productCategoryEnum = pgEnum("product_category", [
  "SCRIPT",
  "TEMPLATE",
  "PLUGIN",
  "SERVICE",
  "OTHER",
]);
export const accountStatusEnum = pgEnum("account_status", [
  "ACTIVE",
  "SUSPENDED",
  "BANNED",
]);
export const reviewStatusEnum = pgEnum("review_status", [
  "APPROVED",
  "PENDING",
  "REJECTED",
]);
export const maintenancePlanEnum = pgEnum("maintenance_plan", [
  "BASIC",
  "PRO",
  "ENTERPRISE",
]);
export const billingCycleEnum = pgEnum("billing_cycle", ["MONTHLY", "ANNUAL"]);
export const trialStatusEnum = pgEnum("trial_status", [
  "ACTIVE",
  "EXPIRED",
  "CONVERTED",
]);
export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "ACTIVE",
  "CANCELLED",
  "EXPIRED",
]);
export const projectStatusEnum = pgEnum("project_status", [
  "SHIPPED",
  "IN_PROGRESS",
  "QUEUED",
]);
export const productAvailabilityEnum = pgEnum("product_availability", [
  "AVAILABLE",
  "COMING_SOON",
]);
export const skillLayerEnum = pgEnum("skill_layer", [
  "apps",
  "backend",
  "infra",
]);
export const proofKindEnum = pgEnum("proof_kind", [
  "Product",
  "Client",
  "Open source",
  "Role",
  "Coursework",
]);

// ─── Users & Sessions (Zitadel OIDC + hand-written cookie sessions) ──────────
// uuid ids preserve the existing FK references from the app tables (orders,
// reviews, notifications, …) to user.id. Zitadel's `sub` lives in `zitadel_id`.
export const users = pgTable("user", {
  id: uuid("id").primaryKey().defaultRandom(),
  zitadelId: text("zitadel_id").unique(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: userRoleEnum("role").default("CUSTOMER").notNull(),
  accountStatus: accountStatusEnum("account_status").default("ACTIVE").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Stores only a SHA-256 hash of the session token so a DB leak cannot hijack
// live sessions. `id_token` is kept for Zitadel's end-session redirect.
export const sessions = pgTable(
  "session",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    expiresAt: timestamp("expires_at").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    idToken: text("id_token"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => ({ userIdx: index("session_user_idx").on(t.userId) })
);

// Rate-limit storage shared across server instances (persisted in Postgres).
export const rateLimits = pgTable("rateLimit", {
  id: text("id").primaryKey(),
  key: text("key"),
  count: integer("count"),
  lastRequest: bigint("last_request", { mode: "number" }),
});

// ─── Products (Digital Storefront) ───────────────────────────────────────────
export const products = pgTable(
  "product",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    price: numeric("price", { precision: 10, scale: 2 }).notNull(), // in USD
    currency: text("currency").default("USD").notNull(),
    category: productCategoryEnum("category").default("OTHER").notNull(),
    variantId: text("variant_id"), // Lemon Squeezy Variant ID
    downloadUrl: text("download_url"),
    previewUrl: text("preview_url"),
    thumbnailUrl: text("thumbnail_url"),
    screenshots: text("screenshots").array().default([]).notNull(),
    availability: productAvailabilityEnum("availability").default("AVAILABLE").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => ({ slugIdx: index("product_slug_idx").on(t.slug) })
);

// ─── Orders ───────────────────────────────────────────────────────────────────
export const orders = pgTable(
  "order",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    gateway: gatewayEnum("gateway").notNull(),
    externalOrderId: text("external_order_id").unique(),
    status: orderStatusEnum("status").default("PENDING").notNull(),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    currency: text("currency").default("USD").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdx: index("order_user_idx").on(t.userId),
    statusIdx: index("order_status_idx").on(t.status),
  })
);

// ─── Licenses ─────────────────────────────────────────────────────────────────
export const licenses = pgTable("license", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "restrict" }),
  licenseKey: text("license_key").notNull().unique(),
  isActive: boolean("is_active").default(true).notNull(),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Blog Posts ───────────────────────────────────────────────────────────────
export const blogPosts = pgTable(
  "blog_post",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    content: text("content"), // Rich text (HTML / Markdown)
    excerpt: text("excerpt"),
    coverImage: text("cover_image"),
    category: text("category"),
    isPublished: boolean("is_published").default(false).notNull(),
    isFeatured: boolean("is_featured").default(false).notNull(),
    authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
    externalLink: text("external_link"), // Keep legacy external links
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => ({
    slugIdx: index("blog_slug_idx").on(t.slug),
    publishedIdx: index("blog_published_idx").on(t.isPublished),
  })
);

// ─── Portfolio Projects ───────────────────────────────────────────────────────
export const projects = pgTable(
  "project",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    category: text("category").notNull(),
    status: projectStatusEnum("status").default("SHIPPED").notNull(),
    clientName: text("client_name"),
    year: text("year"),
    techStack: text("tech_stack").array().default([]).notNull(),
    image: text("image"),
    description: text("description"), // What it does
    aim: text("aim"), // Why it was built / problem solved
    impact: text("impact"), // Concrete improvements & help provided to the client
    liveUrl: text("live_url"),
    repoUrl: text("repo_url"),
    isFeatured: boolean("is_featured").default(false).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => ({
    slugIdx: index("project_slug_idx").on(t.slug),
    statusIdx: index("project_status_idx").on(t.status),
  })
);

// ─── Client Logos (verified clients only) ────────────────────────────────────
export const clientLogos = pgTable("client_logo", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  logoUrl: text("logo_url").notNull(),
  websiteUrl: text("website_url"),
  wordmark: text("wordmark"),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Education Entries (dynamic resume CMS) ──────────────────────────────────
export const educationEntries = pgTable("education", {
  id: uuid("id").primaryKey().defaultRandom(),
  institution: text("institution").notNull(),
  program: text("program").notNull(),
  period: text("period").notNull(),
  statusLabel: text("status_label"), // e.g. "In progress", "Completed"
  description: text("description"),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── Work Experience Entries (dynamic resume CMS) ────────────────────────────
export const workExperiences = pgTable("work_experience", {
  id: uuid("id").primaryKey().defaultRandom(),
  role: text("role").notNull(),
  organization: text("organization").notNull(),
  location: text("location"),
  period: text("period").notNull(),
  description: text("description"),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── Skills & Skill Proofs (proof-backed, zero percentage bars) ──────────────
export const skills = pgTable("skill", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  layer: skillLayerEnum("layer").notNull(),
  context: text("context").notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const skillProofs = pgTable("skill_proof", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull().unique(),
  kind: proofKindEnum("kind").notNull(),
  years: text("years").notNull(),
  startYear: integer("start_year").notNull(),
  summary: text("summary").notNull(),
  liveUrl: text("live_url"),
  codeUrl: text("code_url"),
  projectId: uuid("project_id").references(() => projects.id, { onDelete: "set null" }),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const skillProofLinks = pgTable(
  "skill_proof_link",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    proofId: uuid("proof_id")
      .notNull()
      .references(() => skillProofs.id, { onDelete: "cascade" }),
  },
  (t) => ({
    pairUniq: uniqueIndex("skill_proof_pair_uniq").on(t.skillId, t.proofId),
    skillIdx: index("skill_proof_link_skill_idx").on(t.skillId),
    proofIdx: index("skill_proof_link_proof_idx").on(t.proofId),
  })
);

// ─── Testimonials ─────────────────────────────────────────────────────────────
export const testimonials = pgTable("testimonial", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  avatar: text("avatar"),
  role: text("role"),
  rating: integer("rating").default(5).notNull(),
  testimonial: text("testimonial").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Services ─────────────────────────────────────────────────────────────────
export const services = pgTable("service", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  icon: text("icon").notNull(),
  description: text("description").notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
});

// ─── Banned Emails (permanent ban tracking) ──────────────────────────────────
export const bannedEmails = pgTable("banned_email", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  reason: text("reason"),
  bannedAt: timestamp("banned_at").defaultNow().notNull(),
  bannedBy: uuid("banned_by").references(() => users.id, { onDelete: "set null" }),
});

// ─── Reviews ─────────────────────────────────────────────────────────────────
export const reviews = pgTable(
  "review",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    status: reviewStatusEnum("status").default("PENDING").notNull(),
    helpfulCount: integer("helpful_count").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => ({
    productIdx: index("review_product_idx").on(t.productId),
    userIdx: index("review_user_idx").on(t.userId),
    statusIdx: index("review_status_idx").on(t.status),
    userProductUniq: uniqueIndex("review_user_product_uniq").on(t.userId, t.productId),
  })
);

export const reviewHelpfulVotes = pgTable(
  "review_helpful_vote",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    reviewIdx: index("helpful_vote_review_idx").on(t.reviewId),
    userReviewUniq: uniqueIndex("helpful_vote_user_review_uniq").on(t.reviewId, t.userId),
  })
);

// ─── Chat Memory (registered user conversation history) ───────────────────────
export const chatMessages = pgTable(
  "chat_message",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // "user" | "assistant"
    content: text("content").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdx: index("chat_message_user_idx").on(t.userId),
    userTimeIdx: index("chat_message_user_time_idx").on(t.userId, t.createdAt),
  })
);

// ─── Maintenance Trials ───────────────────────────────────────────────────────
export const maintenanceTrials = pgTable(
  "maintenance_trial",
  {
    id:            uuid("id").primaryKey().defaultRandom(),
    userId:        uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    plan:          maintenancePlanEnum("plan").notNull(),
    billingCycle:  billingCycleEnum("billing_cycle").notNull(),
    websiteUrl:    text("website_url").notNull(),
    status:        trialStatusEnum("status").notNull().default("ACTIVE"),
    trialStartsAt: timestamp("trial_starts_at").defaultNow().notNull(),
    trialEndsAt:   timestamp("trial_ends_at").notNull(),
    notifiedAt:    timestamp("notified_at"),
    createdAt:     timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdx:   index("trial_user_idx").on(t.userId),
    statusIdx: index("trial_status_idx").on(t.status),
    endsIdx:   index("trial_ends_idx").on(t.trialEndsAt),
    // Two simultaneous sign-ups must not both create an active trial.
    oneActivePerUser: uniqueIndex("trial_one_active_per_user")
      .on(t.userId)
      .where(sql`${t.status} = 'ACTIVE'`),
  })
);

// ─── Subscriptions ────────────────────────────────────────────────────────────
export const subscriptions = pgTable(
  "subscription",
  {
    id:               uuid("id").primaryKey().defaultRandom(),
    userId:           uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    trialId:          uuid("trial_id").references(() => maintenanceTrials.id, { onDelete: "set null" }),
    plan:             maintenancePlanEnum("plan").notNull(),
    billingCycle:     billingCycleEnum("billing_cycle").notNull(),
    status:           subscriptionStatusEnum("status").notNull().default("ACTIVE"),
    lsSubscriptionId: text("ls_subscription_id").notNull().unique(),
    lsVariantId:      text("ls_variant_id").notNull(),
    currentPeriodEnd: timestamp("current_period_end").notNull(),
    cancelledAt:      timestamp("cancelled_at"),
    createdAt:        timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdx:   index("sub_user_idx").on(t.userId),
    statusIdx: index("sub_status_idx").on(t.status),
  })
);

// ─── Project Inquiries ────────────────────────────────────────────────────────
export const projectInquiries = pgTable(
  "project_inquiry",
  {
    id:        uuid("id").primaryKey().defaultRandom(),
    name:      text("name").notNull(),
    email:     text("email").notNull(),
    company:   text("company"),
    plan:      text("plan").notNull(),
    timeline:  text("timeline").notNull(),
    vision:    text("vision").notNull(),
    status:        text("status").notNull().default("NEW"),          // NEW | REVIEWED | CLOSED
    paymentStatus: text("payment_status").notNull().default("PENDING"), // PENDING | DEPOSIT_RECEIVED | PAID_IN_FULL
    paymentNote:   text("payment_note"),
    createdAt:     timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    statusIdx: index("inquiry_status_idx").on(t.status),
    emailIdx:  index("inquiry_email_idx").on(t.email),
  })
);

// ─── Inquiry Payment Logs ────────────────────────────────────────────────────
export const inquiryPaymentLogs = pgTable(
  "inquiry_payment_log",
  {
    id:        uuid("id").primaryKey().defaultRandom(),
    inquiryId: uuid("inquiry_id").notNull().references(() => projectInquiries.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(), // DEPOSIT | FULL_PAYMENT | NOTE | STATUS_CHANGE
    amount:    text("amount"),
    note:      text("note").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    inquiryIdx: index("plog_inquiry_idx").on(t.inquiryId),
  })
);

// ─── Notifications ────────────────────────────────────────────────────────────
export const notifications = pgTable(
  "notification",
  {
    id:        uuid("id").primaryKey().defaultRandom(),
    userId:    uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title:     text("title").notNull(),
    message:   text("message").notNull(),
    type:      text("type").notNull().default("INFO"), // INFO | WARNING | PAYMENT | ACCOUNT
    read:      boolean("read").notNull().default(false),
    link:      text("link"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    userIdx: index("notif_user_idx").on(t.userId),
    readIdx: index("notif_read_idx").on(t.read),
  })
);

// ─── Relations ────────────────────────────────────────────────────────────────
import { relations, sql } from "drizzle-orm";

export const usersRelations = relations(users, ({ many }) => ({
  orders:             many(orders),
  licenses:           many(licenses),
  sessions:           many(sessions),
  blogPosts:          many(blogPosts),
  reviews:            many(reviews),
  chatMessages:       many(chatMessages),
  maintenanceTrials:  many(maintenanceTrials),
  subscriptions:      many(subscriptions),
  notifications:      many(notifications),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
}));

export const inquiryPaymentLogsRelations = relations(inquiryPaymentLogs, ({ one }) => ({
  inquiry: one(projectInquiries, { fields: [inquiryPaymentLogs.inquiryId], references: [projectInquiries.id] }),
}));

export const projectInquiriesRelations = relations(projectInquiries, ({ many }) => ({
  paymentLogs: many(inquiryPaymentLogs),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  user: one(users, { fields: [chatMessages.userId], references: [users.id] }),
}));

export const productsRelations = relations(products, ({ many }) => ({
  orders: many(orders),
  licenses: many(licenses),
  reviews: many(reviews),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [orders.productId],
    references: [products.id],
  }),
  licenses: many(licenses),
  reviews: many(reviews),
}));

export const licensesRelations = relations(licenses, ({ one }) => ({
  user: one(users, {
    fields: [licenses.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [licenses.productId],
    references: [products.id],
  }),
  order: one(orders, {
    fields: [licenses.orderId],
    references: [orders.id],
  }),
}));

export const blogPostsRelations = relations(blogPosts, ({ one }) => ({
  author: one(users, {
    fields: [blogPosts.authorId],
    references: [users.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one, many }) => ({
  user: one(users, { fields: [reviews.userId], references: [users.id] }),
  product: one(products, { fields: [reviews.productId], references: [products.id] }),
  order: one(orders, { fields: [reviews.orderId], references: [orders.id] }),
  helpfulVotes: many(reviewHelpfulVotes),
}));

export const reviewHelpfulVotesRelations = relations(reviewHelpfulVotes, ({ one }) => ({
  review: one(reviews, { fields: [reviewHelpfulVotes.reviewId], references: [reviews.id] }),
  user: one(users, { fields: [reviewHelpfulVotes.userId], references: [users.id] }),
}));

export const maintenanceTrialsRelations = relations(maintenanceTrials, ({ one }) => ({
  user: one(users, { fields: [maintenanceTrials.userId], references: [users.id] }),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, { fields: [subscriptions.userId], references: [users.id] }),
  trial: one(maintenanceTrials, { fields: [subscriptions.trialId], references: [maintenanceTrials.id] }),
}));

export const projectsRelations = relations(projects, ({ many }) => ({
  skillProofs: many(skillProofs),
}));

export const skillsRelations = relations(skills, ({ many }) => ({
  proofLinks: many(skillProofLinks),
}));

export const skillProofsRelations = relations(skillProofs, ({ one, many }) => ({
  project: one(projects, { fields: [skillProofs.projectId], references: [projects.id] }),
  skillLinks: many(skillProofLinks),
}));

export const skillProofLinksRelations = relations(skillProofLinks, ({ one }) => ({
  skill: one(skills, { fields: [skillProofLinks.skillId], references: [skills.id] }),
  proof: one(skillProofs, { fields: [skillProofLinks.proofId], references: [skillProofs.id] }),
}));

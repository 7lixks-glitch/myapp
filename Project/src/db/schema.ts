import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  timestamp,
  boolean,
  pgEnum,
  uniqueIndex,
  index,
  bigint,
} from "drizzle-orm/pg-core";

// ─────────────────────────────────────────────────────────────────────────────
// Enums
// ─────────────────────────────────────────────────────────────────────────────
export const userRoleEnum = pgEnum("user_role", ["admin", "employee", "viewer"]);
export const documentDirectionEnum = pgEnum("document_direction", [
  "incoming",
  "outgoing",
]);
export const documentStatusEnum = pgEnum("document_status", [
  "received",
  "in_progress",
  "approved",
  "rejected",
  "archived",
]);
export const priorityEnum = pgEnum("priority", ["low", "normal", "high", "urgent"]);

// ─────────────────────────────────────────────────────────────────────────────
// Departments
// ─────────────────────────────────────────────────────────────────────────────
export const departments = pgTable(
  "departments",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 160 }).notNull(),
    code: varchar("code", { length: 32 }).notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("departments_code_unique").on(t.code)],
);

// ─────────────────────────────────────────────────────────────────────────────
// Users
// ─────────────────────────────────────────────────────────────────────────────
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: varchar("email", { length: 200 }).notNull(),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    role: userRoleEnum("role").notNull().default("employee"),
    departmentId: integer("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    active: boolean("active").notNull().default(true),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("users_email_unique").on(t.email)],
);

// ─────────────────────────────────────────────────────────────────────────────
// Tags
// ─────────────────────────────────────────────────────────────────────────────
export const tags = pgTable(
  "tags",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 64 }).notNull(),
    color: varchar("color", { length: 16 }).notNull().default("#64748b"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("tags_name_unique").on(t.name)],
);

// ─────────────────────────────────────────────────────────────────────────────
// Documents
// ─────────────────────────────────────────────────────────────────────────────
export const documents = pgTable(
  "documents",
  {
    id: serial("id").primaryKey(),
    referenceNo: varchar("reference_no", { length: 64 }).notNull(),
    subject: varchar("subject", { length: 300 }).notNull(),
    body: text("body"),
    direction: documentDirectionEnum("direction").notNull(),
    status: documentStatusEnum("status").notNull().default("received"),
    priority: priorityEnum("priority").notNull().default("normal"),

    // Incoming: who sent it. Outgoing: who is recipient.
    correspondent: varchar("correspondent", { length: 200 }).notNull(),
    correspondentContact: varchar("correspondent_contact", { length: 200 }),

    departmentId: integer("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    assignedToUserId: integer("assigned_to_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdByUserId: integer("created_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),

    documentDate: timestamp("document_date", { withTimezone: true })
      .notNull()
      .defaultNow(),
    dueDate: timestamp("due_date", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),

    confidential: boolean("confidential").notNull().default(false),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("documents_reference_unique").on(t.referenceNo),
    index("documents_direction_idx").on(t.direction),
    index("documents_status_idx").on(t.status),
    index("documents_created_at_idx").on(t.createdAt),
  ],
);

// ─────────────────────────────────────────────────────────────────────────────
// Document Tags (m2m)
// ─────────────────────────────────────────────────────────────────────────────
export const documentTags = pgTable(
  "document_tags",
  {
    documentId: integer("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    tagId: integer("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("document_tags_unique").on(t.documentId, t.tagId)],
);

// ─────────────────────────────────────────────────────────────────────────────
// Files (attachments)
// ─────────────────────────────────────────────────────────────────────────────
export const files = pgTable(
  "files",
  {
    id: serial("id").primaryKey(),
    documentId: integer("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    originalName: varchar("original_name", { length: 300 }).notNull(),
    storagePath: varchar("storage_path", { length: 500 }).notNull(),
    mimeType: varchar("mime_type", { length: 120 }).notNull(),
    size: bigint("size", { mode: "number" }).notNull(),
    checksum: varchar("checksum", { length: 128 }),
    uploadedByUserId: integer("uploaded_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("files_document_idx").on(t.documentId)],
);

// ─────────────────────────────────────────────────────────────────────────────
// Audit logs
// ─────────────────────────────────────────────────────────────────────────────
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 64 }).notNull(),
    entityType: varchar("entity_type", { length: 64 }).notNull(),
    entityId: integer("entity_id"),
    details: text("details"),
    ip: varchar("ip", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("audit_user_idx").on(t.userId),
    index("audit_created_idx").on(t.createdAt),
  ],
);

// ─────────────────────────────────────────────────────────────────────────────
// Sessions (refresh-style; we mainly use stateless JWT but keep a revocation
// list for forced logout)
// ─────────────────────────────────────────────────────────────────────────────
export const revokedTokens = pgTable("revoked_tokens", {
  jti: varchar("jti", { length: 64 }).primaryKey(),
  userId: integer("user_id").notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Document = typeof documents.$inferSelect;
export type NewDocument = typeof documents.$inferInsert;
export type Department = typeof departments.$inferSelect;
export type FileRow = typeof files.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
export type Tag = typeof tags.$inferSelect;

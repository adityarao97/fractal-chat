import { pgTable, uuid, text, timestamp, pgEnum, integer } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';


export const users = pgTable('user', {
    id: text('id')
        .primaryKey()
        .$defaultFn(() => crypto.randomUUID()),
    name: text('name'),
    email: text('email').unique(),
    emailVerified: timestamp('emailVerified', { mode: 'date' }),
    image: text('image'),
    onboardingCompleted: text('onboarding_completed').default('false'), // Using text for boolean-like flag if simple, or use boolean
    profession: text('profession'),
    socials: text('socials'), // JSON stringified or we can use jsonb
});

export const accounts = pgTable(
    'account',
    {
        userId: text('userId')
            .notNull()
            .references(() => users.id, { onDelete: 'cascade' }),
        type: text('type').notNull(),
        provider: text('provider').notNull(),
        providerAccountId: text('providerAccountId').notNull(),
        refresh_token: text('refresh_token'),
        access_token: text('access_token'),
        expires_at: integer('expires_at'), // Changed to integer to match NextAuth standard
        token_type: text('token_type'),
        scope: text('scope'),
        id_token: text('id_token'),
        session_state: text('session_state'),
    },
    (account) => [
        {
            compoundKey: [account.provider, account.providerAccountId],
        },
    ]
);

export const sessions = pgTable('session', {
    sessionToken: text('sessionToken').primaryKey(),
    userId: text('userId')
        .notNull()
        .references(() => users.id, { onDelete: 'cascade' }),
    expires: timestamp('expires', { mode: 'date' }).notNull(),
});

export const verificationTokens = pgTable(
    'verificationToken',
    {
        identifier: text('identifier').notNull(),
        token: text('token').notNull(),
        expires: timestamp('expires', { mode: 'date' }).notNull(),
    },
    (verificationToken) => [
        {
            compositePk: [verificationToken.identifier, verificationToken.token],
        },
    ]
);

export const roleEnum = pgEnum('role', ['system', 'user', 'assistant']);
export const threadStatusEnum = pgEnum('thread_status', ['active', 'archived', 'merged']);

export const threads = pgTable('threads', {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('userId').references(() => users.id, { onDelete: 'cascade' }), // Added userId
    title: text('title').notNull().default('New Thread'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    parentThreadId: uuid('parent_thread_id'), // Recursive Foreign Key
    status: threadStatusEnum('status').default('active').notNull(),
});

export const threadsRelations = relations(threads, ({ one, many }) => ({
    user: one(users, {
        fields: [threads.userId],
        references: [users.id],
    }),
    parent: one(threads, {
        fields: [threads.parentThreadId],
        references: [threads.id],
        relationName: 'child_threads',
    }),
    children: many(threads, {
        relationName: 'child_threads',
    }),
    messages: many(messages),
}));

export const messages = pgTable('messages', {
    id: uuid('id').defaultRandom().primaryKey(),
    threadId: uuid('thread_id')
        .references(() => threads.id, { onDelete: 'cascade' })
        .notNull(),
    role: roleEnum('role').notNull(),
    content: text('content').notNull(),
    metadata: text('metadata'), // JSON string: { source: 'gemini' | 'exa' | 'supermemory' }
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const messagesRelations = relations(messages, ({ one }) => ({
    thread: one(threads, {
        fields: [messages.threadId],
        references: [threads.id],
    }),
}));

export const userFacts = pgTable('user_facts', {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('userId').references(() => users.id, { onDelete: 'cascade' }).notNull(),
    category: text('category').notNull(), // e.g. "Work", "Location", "Tech"
    attribute: text('attribute').notNull(), // e.g. "Company", "City"
    value: text('value').notNull(), // e.g. "Google", "San Francisco"
    confidence: integer('confidence').default(100),
    source: text('source'), // "chat", "linkedin_crawl"
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userFactsRelations = relations(userFacts, ({ one }) => ({
    user: one(users, {
        fields: [userFacts.userId],
        references: [users.id],
    }),
}));


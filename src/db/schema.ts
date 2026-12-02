import { relations, sql } from 'drizzle-orm';
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const pets = sqliteTable('pets', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  species: text('species', { enum: ['dog', 'cat'] }).notNull(),
  birthDate: text('birth_date'),
  sex: text('sex', { enum: ['female', 'male', 'unknown'] })
    .notNull()
    .default('unknown'),
  profileImageUrl: text('profile_image_url'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .default(sql`(unixepoch())`),
});

// N:N link: one user can be associated with many pets, and each pet with many users.
export const userPets = sqliteTable(
  'user_pets',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    petId: text('pet_id')
      .notNull()
      .references(() => pets.id, { onDelete: 'cascade' }),
    relationship: text('relationship', {
      enum: ['owner', 'family_member', 'caregiver'],
    })
      .notNull()
      .default('owner'),
    isPrimary: integer('is_primary', { mode: 'boolean' })
      .notNull()
      .default(false),
    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.petId] }),
    index('user_pets_pet_id_idx').on(table.petId),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  petLinks: many(userPets),
}));

export const petsRelations = relations(pets, ({ many }) => ({
  userLinks: many(userPets),
}));

export const userPetsRelations = relations(userPets, ({ one }) => ({
  user: one(users, {
    fields: [userPets.userId],
    references: [users.id],
  }),
  pet: one(pets, {
    fields: [userPets.petId],
    references: [pets.id],
  }),
}));

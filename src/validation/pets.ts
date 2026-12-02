import { z } from 'zod';

export const createPetSchema = z.object({
  name: z.string().trim().min(1).max(60),
  species: z.enum(['dog', 'cat']),
  birthDate: z.iso.date().nullable().optional(),
  sex: z.enum(['female', 'male', 'unknown']).default('unknown'),
  profileImageUrl: z.url().nullable().optional(),
});

export const linkUserToPetSchema = z.object({
  userId: z.string().min(1),
  petId: z.string().min(1),
  relationship: z.enum(['owner', 'family_member', 'caregiver']).default('owner'),
  isPrimary: z.boolean().default(false),
});

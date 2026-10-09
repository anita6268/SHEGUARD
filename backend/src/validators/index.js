import { z } from 'zod';

export const guardianSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  relationship: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  priority: z.number().min(1).max(5).optional(),
  isPrimary: z.boolean().optional(),
  active: z.boolean().optional(),
});

export const reportSchema = z.object({
  category: z.enum([
    'poor_lighting',
    'harassment',
    'suspicious_activity',
    'unsafe_transport',
    'road_issue',
    'other',
  ]),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  severity: z.enum(['low', 'medium', 'high']).optional(),
  location: z
    .object({
      lat: z.number().optional(),
      lng: z.number().optional(),
      label: z.string().optional(),
    })
    .optional(),
});

export const journeySchema = z.object({
  name: z.string().min(2, 'Journey name is required'),
  startLocation: z.string().optional(),
  destination: z.string().min(2, 'Destination is required'),
  expectedArrival: z.string().or(z.coerce.date()),
  checkInIntervalMin: z.number().min(1).max(1440).optional(),
  guardians: z.array(z.string()).optional(),
  note: z.string().max(500).optional(),
});

export const checkInSchema = z.object({
  status: z.enum(['safe', 'help', 'sos']),
  location: z
    .object({
      lat: z.number().optional(),
      lng: z.number().optional(),
      accuracy: z.number().optional(),
    })
    .optional(),
  note: z.string().optional(),
});

export const locationSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  accuracy: z.number().optional(),
});

export const resourceSchema = z.object({
  name: z.string().min(2),
  category: z.enum(['police', 'ambulance', 'women_helpline', 'hospital', 'local_emergency']),
  phone: z.string().optional(),
  description: z.string().optional(),
  region: z.string().optional(),
  isDefault: z.boolean().optional(),
});

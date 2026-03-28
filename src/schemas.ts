import { z } from "zod";

export const UserIdentificationSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
});

export const OtpVerifySchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6, "OTP must be 6 digits"),
});

export const CertificationSchema = z.object({
  type: z.enum(["CA", "ACCA", "CPA", "CIA", "CISA"]),
  licenseNumber: z.string().min(1, "License number is required"),
  yearOfQualification: z
    .number()
    .int()
    .min(1950)
    .max(new Date().getFullYear()),
});

export const AuditorProfileSchema = z.object({
  email: z.string().email(),
  certifications: z.array(CertificationSchema).min(1, "At least one certification required"),
  primaryAuditSector: z.enum(["Financial Services", "Manufacturing", "Public Sector"]),
  specializedAuditArea: z.string().min(1, "Specialized audit area is required"),
  jurisdictions: z.array(z.string()).min(1, "Select at least one jurisdiction"),
  independenceDeclaration: z.literal(true, {
    errorMap: () => ({ message: "You must declare independence" }),
  }),
});

export type UserIdentification = z.infer<typeof UserIdentificationSchema>;
export type OtpVerify = z.infer<typeof OtpVerifySchema>;
export type Certification = z.infer<typeof CertificationSchema>;
export type AuditorProfile = z.infer<typeof AuditorProfileSchema>;

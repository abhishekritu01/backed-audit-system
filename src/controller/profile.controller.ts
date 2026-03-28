import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
import {
  UserIdentificationSchema,
  OtpVerifySchema,
  AuditorProfileSchema,
} from "../schemas";
import { ZodError } from "zod";

/**
 * =========================
 * SEND OTP
 * =========================
 */
export const sendOtp = async (req: Request, res: Response) => {
  try {
    const data = UserIdentificationSchema.parse(req.body);

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
    });

    const OTP = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Math.floor(Date.now() / 1000) + 60; // 60 sec

    if (existing) {
      await prisma.user.update({
        where: { email: data.email },
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          otp: OTP,
          otpExpiresAt: expiresAt,
          isVerified: false,
        },
      });
    } else {
      await prisma.user.create({
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          otp: OTP,
          otpExpiresAt: expiresAt,
        },
      });
    }

    console.log(`[OTP] ${data.email}: ${OTP}`);

    res.json({
      success: true,
      message: "OTP sent successfully",
    });
  } catch (err) {
    if (err instanceof ZodError) {
      return res.status(400).json({
        success: false,
        errors: err.flatten().fieldErrors,
      });
    }

    console.error(err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

/**
 * =========================
 * VERIFY OTP
 * =========================
 */
export const verifyOtp = async (req: Request, res: Response) => {
  try {
    const data = OtpVerifySchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: data.email },
      select: {
        id: true,
        otp: true,
        otpExpiresAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.otpExpiresAt || Math.floor(Date.now() / 1000) > user.otpExpiresAt) {
      return res.status(400).json({
        success: false,
        message: "OTP expired",
      });
    }

    if (user.otp !== data.otp) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    await prisma.user.update({
      where: { email: data.email },
      data: {
        isVerified: true,
        otp: null,
        otpExpiresAt: null,
      },
    });

    res.json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (err) {
    if (err instanceof ZodError) {
      return res.status(400).json({
        success: false,
        errors: err.flatten().fieldErrors,
      });
    }

    console.error(err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

/**
 * =========================
 * COMPLETE PROFILE
 * =========================
 */
export const completeProfile = async (req: Request, res: Response) => {
  try {
    const data = AuditorProfileSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true, isVerified: true },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Email not verified",
      });
    }

    // TRANSACTION (important)
    await prisma.$transaction([
      prisma.auditorProfile.upsert({
        where: { userId: user.id },
        update: {
          primaryAuditSector: data.primaryAuditSector,
          specializedAuditArea: data.specializedAuditArea,
          jurisdictions: JSON.stringify(data.jurisdictions),
          independenceDeclaration: true,
        },
        create: {
          userId: user.id,
          primaryAuditSector: data.primaryAuditSector,
          specializedAuditArea: data.specializedAuditArea,
          jurisdictions: JSON.stringify(data.jurisdictions),
          independenceDeclaration: true,
        },
      }),

      prisma.certification.deleteMany({
        where: { userId: user.id },
      }),

      prisma.certification.createMany({
        data: data.certifications.map((cert: any) => ({
          userId: user.id,
          type: cert.type,
          licenseNumber: cert.licenseNumber,
          yearOfQualification: cert.yearOfQualification,
        })),
      }),
    ]);

    res.json({
      success: true,
      message: "Profile completed successfully",
    });
  } catch (err) {
    if (err instanceof ZodError) {
      return res.status(400).json({
        success: false,
        errors: err.flatten().fieldErrors,
      });
    }

    console.error(err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

/**
 * =========================
 * GET PROFILE BY EMAIL
 * =========================
 */
export const getProfileByEmail = async (req: Request, res: Response) => {
  try {
    const { email } = req.params;

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        profile: true,
        certifications: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      data: {
        user: {
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          createdAt: user.createdAt,
        },
        profile: user.profile
          ? {
              primaryAuditSector: user.profile.primaryAuditSector,
              specializedAuditArea: user.profile.specializedAuditArea,
              jurisdictions: JSON.parse(user.profile.jurisdictions),
              certifications: user.certifications.map((c) => ({
                type: c.type,
                licenseNumber: c.licenseNumber,
                yearOfQualification: c.yearOfQualification,
              })),
            }
          : null,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

/**
 * =========================
 * GET ALL PROFILES list
 * =========================
 */
export const getAllProfiles = async (req: Request, res: Response) => {
  try {
    console.log("getAllProfiles called");

    const profiles = await prisma.auditorProfile.findMany({
      include: {
        user: true,
      },
    });

    console.log("DB result:", profiles);

    res.json({
      success: true,
      data: profiles,
    });
  } catch (err) {
    console.error("ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
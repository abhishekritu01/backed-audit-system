import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

import { Request, Response } from "express";

import { UserIdentificationSchema, OtpVerifySchema } from "../schemas";
import { ZodError } from "zod";

// SEND OTP
// export const sendOtp = async (req: Request, res: Response) => {
//   try {
//     const data = UserIdentificationSchema.parse(req.body);

//     const existing = await prisma.user.findUnique({
//       where: { email: data.email },
//     });

//     const OTP = "123456";
//     const expiresAt = Math.floor(Date.now() / 1000) + 60; // seconds

//     if (existing) {
//       // await prisma.user.update({
//       //   where: { email: data.email },
//       //   data: {
//       //     firstName: data.firstName,
//       //     lastName: data.lastName,
//       //     otp: OTP,
//       //     otpExpiresAt: expiresAt,
//       //     isVerified: false,
//       //   },
//       // });

    
//     } else {
//       await prisma.user.create({
//         data: {
//           firstName: data.firstName,
//           lastName: data.lastName,
//           email: data.email,
//           otp: OTP,
//           otpExpiresAt: expiresAt,
//         },
//       });
//     }

//     console.log(`[OTP] ${data.email}: ${OTP}`);

//     res.json({
//       success: true,
//       message: "OTP sent successfully (use 123456)",
//     });
//   } catch (err) {
//     if (err instanceof ZodError) {
//       return res.status(400).json({
//         success: false,
//         errors: err.flatten().fieldErrors,
//       });
//     }

//     console.error(err);
//     res.status(500).json({ success: false, message: "Internal server error" });
//   }
// };


export const sendOtp = async (req: Request, res: Response) => {
  try {
    const data = UserIdentificationSchema.parse(req.body);

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existing) {
      // If user already exists, return a message
      return res.status(400).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    // Generate OTP and expiration
    const OTP = "123456";
    const expiresAt = Math.floor(Date.now() / 1000) + 60; // expires in 60 seconds

    // Create new user with OTP
    await prisma.user.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        otp: OTP,
        otpExpiresAt: expiresAt,
        isVerified: false, // optional, depending on your schema
      },
    });

    console.log(`[OTP] ${data.email}: ${OTP}`);

    res.json({
      success: true,
      message: "OTP sent successfully (use 123456)",
    });
  } catch (err) {
    if (err instanceof ZodError) {
      return res.status(400).json({
        success: false,
        errors: err.flatten().fieldErrors,
      });
    }

    console.error(err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};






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

    if (!user.otpExpiresAt || Date.now() / 1000 > user.otpExpiresAt) {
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
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};
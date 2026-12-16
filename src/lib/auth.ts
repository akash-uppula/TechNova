import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/db/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },

  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,

    sendVerificationEmail: async ({ user, url }) => {
      if (process.env.NODE_ENV === "development") {
        console.info(`[TestNova] Verification link for ${user.email}: ${url}`);
        return;
      }

      throw new Error("Production email delivery is not configured.");
    },
  },

  user: {
    modelName: "User",

    fields: {
      name: "firstName",
    },

    additionalFields: {
      lastName: {
        type: "string",
        required: false,
        input: true,
      },

      phone: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },

  advanced: {
    database: {
      generateId: "uuid",
    },
  },
});

import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("E-mail invalido"),
  password: z.string().min(1, "Informe a senha"),
});

export const registerSchema = z.object({
  companyName: z.string().min(2, "Informe o nome da empresa"),
  name: z.string().min(2, "Informe seu nome"),
  email: z.string().email("E-mail invalido"),
  password: z.string().min(8, "A senha deve ter ao menos 8 caracteres"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;

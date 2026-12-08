import { z } from 'zod';

export const quizAnswerSchema = z.object({
  questionId: z.string(),
  answer: z.string(),
  order: z.number(),
});

export const leadSchema = z.object({
  name: z.string().min(2, 'Имя слишком короткое').max(50),
  phone: z.string().min(10, 'Телефон слишком короткий'),
  comment: z.string().optional().or(z.literal('')),
  
  // 👇 Обязательное согласие (должно быть true)
  consent: z.literal(true, {
    message: 'Необходимо согласие на обработку персональных данных',
  }),
  
  answers: z.array(quizAnswerSchema).optional(),
  idempotencyKey: z.string().min(10),
});

export type LeadInput = z.infer<typeof leadSchema>;
export type QuizAnswerInput = z.infer<typeof quizAnswerSchema>;
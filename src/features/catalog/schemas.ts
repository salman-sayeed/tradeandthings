import { z } from "zod";

/** Product id sent by the size popup to the live stock action */
export const productIdSchema = z.string().regex(/^\d{1,18}$/);

import { Request, Response, NextFunction } from "express";
import { AnyZodObject, ZodError } from "zod";

export function validate(schema: AnyZodObject) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      schema.parse({ body: req.body, params: req.params, query: req.query, cookies: req.cookies });
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        res.status(400).json({
          success: false,
          message: "Validation Error",
          errors: err.errors.map((e) => ({ field: e.path.join("."), message: e.message })),
        });
        return;
      }
      next(err);
    }
  };
}

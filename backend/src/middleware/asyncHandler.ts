import { NextFunction, Request, Response } from 'express';

type AsyncController = (req: Request, res: Response, next: NextFunction) => Promise<void>;

export function asyncHandler(controller: AsyncController) {
  return (req: Request, res: Response, next: NextFunction): void => {
    void controller(req, res, next).catch(next);
  };
}

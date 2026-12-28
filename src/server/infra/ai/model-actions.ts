'use server';
import { runAction } from '../run-action';
import { modelIdSchema, saveModelCookie } from './model-cookie';

export const chooseModel = runAction('chooseModel', modelIdSchema, async (modelId) => {
  await saveModelCookie(modelId);
  return modelId;
});

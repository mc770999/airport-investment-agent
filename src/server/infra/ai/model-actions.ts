'use server';
import { runAction } from '../run-action';
import { saveModelCookie } from './model-cookie';
import { chooseModelSchema } from './schemas';

export const chooseModel = runAction('chooseModel', chooseModelSchema, async (modelId) => {
  await saveModelCookie(modelId);
  return modelId;
});

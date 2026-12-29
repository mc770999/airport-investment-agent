import 'server-only';
import { ConversationNotFoundError, InvalidInputError } from '@/common/errors/errors';
import { asksForKey, onlyKeyBox, withoutKeyBox, withoutKeyRequest, withSavedKey } from '@/common/lib/key-box';
import type { AskedQuestion } from '@/common/types/question';
import type { AirportMessage } from '@/common/types/airport-message';
import type { OpenedConversation, Visibility } from '@/common/types/conversation';
import { findDownloadUrl, removeConversationFiles, removeMessageFiles } from '../files/public';
import * as repository from './repository';
import { finishedMessages, hasAnswer, hasContent, presentMessages, storedNames, titleOf, usesTools, withoutUnfinishedTools } from './utils';

type Question = AskedQuestion['question'];
type PreparedQuestion = { id: string; history: AirportMessage[]; messages: AirportMessage[]; title: string; replacesAnswer: boolean };

const findFinishedMessages = async (id: string) => finishedMessages(await repository.findMessages(id));

export const listConversations = repository.findUserConversations;

export const rememberUser = repository.saveUser;

async function checkCanRead(id: string, userId?: string) {
  const conversation = await repository.findConversation(id);
  const isOwner = conversation !== undefined && conversation.userId === userId;
  if (!isOwner && conversation?.visibility !== 'shared') throw new ConversationNotFoundError();
  return { isOwner };
}

export async function openConversation({ id, userId }: { id: string; userId?: string }): Promise<OpenedConversation> {
  const [{ isOwner }, saved] = await Promise.all([checkCanRead(id, userId), findFinishedMessages(id)]);

  const messages = presentMessages(saved, isOwner);
  return { messages: isOwner ? messages : withoutKeyBox(messages), isOwner };
}

export async function openFile({ id, userId, messageId, storedName }: { id: string; userId?: string; messageId: string; storedName: string }) {
  await checkCanRead(id, userId);
  return findDownloadUrl({ conversationId: id, messageId }, storedName);
}

async function openForQuestion(id: string, userId: string, question: Question) {
  const [conversation, saved] = await Promise.all([repository.findConversation(id), findFinishedMessages(id)]);
  const canContinue = conversation ? conversation.userId === userId : await repository.createConversation({ id, userId, title: titleOf(question.text) });
  if (!canContinue) throw new ConversationNotFoundError();
  return { title: conversation?.title ?? titleOf(question.text), history: saved.map(({ createdAt, ...message }): AirportMessage => message) };
}

const saveChange = ({ id, history, title }: PreparedQuestion, messages: AirportMessage[]) =>
  repository.saveChange(id, {
    title,
    removedIds: history.filter((message) => !messages.some((kept) => kept.id === message.id)).map((message) => message.id),
    changed: messages.filter((message) => !history.includes(message)),
  });

export async function prepareQuestion({ id, userId, question, providerName }: { id: string; userId: string; question: Question; providerName?: string }): Promise<PreparedQuestion> {
  const { title, history } = await openForQuestion(id, userId, question);
  const place = history.findIndex((message) => message.id === question.id);
  const isNew = place < 0;
  if (!isNew && place !== history.findLastIndex(({ role }) => role === 'user')) throw new InvalidInputError();

  const earlier = isNew ? withoutKeyRequest(history) : history.slice(0, place);
  const afterQuestion = isNew ? [] : history.slice(place + 1);
  const keyLines = withoutKeyRequest(onlyKeyBox(providerName ? withSavedKey(afterQuestion, providerName) : afterQuestion));
  const asked: AirportMessage = { id: question.id, role: 'user', parts: [{ type: 'text', text: question.text }] };

  const prepared = {
    id, history, messages: [...earlier, asked, ...keyLines],
    title: earlier.length === 0 ? titleOf(question.text) : title,
    replacesAnswer: afterQuestion.some(hasAnswer),
  };
  if (!prepared.replacesAnswer) await saveChange(prepared, prepared.messages);
  return prepared;
}

async function keepAnswer(prepared: PreparedQuestion, response: AirportMessage, failed: boolean) {
  const answer = withoutUnfinishedTools(response);
  const isAnswered = !failed && hasAnswer(answer) && !answer.parts.some(asksForKey);
  const conversation = await repository.findConversation(prepared.id);
  if (!conversation) return [];
  if (!hasContent(answer) || (prepared.replacesAnswer && !isAnswered)) return prepared.replacesAnswer ? prepared.history : prepared.messages;

  const messages = [...prepared.messages.filter((message) => message.id !== answer.id), answer];
  await saveChange(prepared, messages);
  return messages;
}

async function removeUnusedFiles({ id, history }: PreparedQuestion, response: AirportMessage, kept: AirportMessage[]) {
  const changed = [...history.filter((message) => storedNames(message).length > 0 && !kept.includes(message)), ...(usesTools(response) ? [response] : [])];
  const messageIds = [...new Set(changed.map((message) => message.id))];
  await Promise.all(messageIds.map((messageId) => removeMessageFiles({ conversationId: id, messageId }, kept.filter((message) => message.id === messageId).flatMap(storedNames))));
}

export async function saveAnswer(prepared: PreparedQuestion, response: AirportMessage, { failed }: { failed: boolean }) {
  const kept = await keepAnswer(prepared, response, failed);
  await removeUnusedFiles(prepared, response, kept).catch((error) => console.error('[removeUnusedFiles]', error));
}

export async function changeVisibility(userId: string | undefined, id: string, visibility: Visibility) {
  if (!userId || !(await repository.updateVisibility(userId, id, visibility))) throw new ConversationNotFoundError();
}

export async function deleteConversation(userId: string | undefined, id: string) {
  const conversation = await repository.findConversation(id);
  if (!userId || conversation?.userId !== userId) throw new ConversationNotFoundError();
  await removeConversationFiles(id);
  await repository.deleteConversation(userId, id);
}

import 'server-only';
import { ConversationNotFoundError, InvalidInputError } from '@/common/errors/errors';
import { asksForKey, onlyKeyBox, withoutKeyBox, withoutKeyRequest, withSavedKey } from '@/common/lib/key-box';
import type { AirportMessage } from '@/common/types/airport-message';
import type { OpenedConversation, Visibility } from '@/common/types/conversation';
import * as repository from './repository';
import { conversationId } from './schemas';
import { finishedMessages, hasAnswer, hasContent, presentMessages, titleOf, withoutUnfinishedTools } from './utils';

type Question = { id: string; text: string };
type PreparedQuestion = { id: string; history: AirportMessage[]; messages: AirportMessage[]; title: string; replacesAnswer: boolean };

const findFinishedMessages = async (id: string) => finishedMessages(await repository.findMessages(id));

export const listConversations = repository.findUserConversations;

export async function openConversation({ id, userId }: { id: string; userId?: string }): Promise<OpenedConversation> {
  if (!conversationId.safeParse(id).success) throw new ConversationNotFoundError();
  const [conversation, saved] = await Promise.all([repository.findConversation(id), findFinishedMessages(id)]);
  const isOwner = conversation !== undefined && conversation.userId === userId;
  if (!isOwner && conversation?.visibility !== 'shared') throw new ConversationNotFoundError();

  const messages = presentMessages(saved, isOwner);
  return { messages: isOwner ? messages : withoutKeyBox(messages), isOwner };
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

export async function saveAnswer(prepared: PreparedQuestion, response: AirportMessage, { failed }: { failed: boolean }) {
  const answer = withoutUnfinishedTools(response);
  const isAnswered = !failed && hasAnswer(answer) && !answer.parts.some(asksForKey);
  if (!hasContent(answer) || (prepared.replacesAnswer && !isAnswered)) return;
  if (await repository.findConversation(prepared.id)) await saveChange(prepared, [...prepared.messages.filter((message) => message.id !== answer.id), answer]);
}

export async function changeVisibility(userId: string | undefined, id: string, visibility: Visibility) {
  if (!userId || !(await repository.updateVisibility(userId, id, visibility))) throw new ConversationNotFoundError();
}

export async function deleteConversation(userId: string | undefined, id: string) {
  if (!userId || !(await repository.deleteConversation(userId, id))) throw new ConversationNotFoundError();
}

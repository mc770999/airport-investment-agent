import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type ActionResult, UNEXPECTED_FAILURE } from '@/common/errors/action-result';
import type { ErrorCode } from '@/common/errors/codes';
import { asksForKey, withoutKeyRequest, withSavedKey } from '@/common/lib/key-box';
import type { AirportMessage } from '@/common/types/airport-message';
import type { ConversationSummary, Visibility } from '@/common/types/conversation';
import { openConversation as openSaved } from '@/server/modules/conversations/action';
import { chatSettings } from '../config';
import { textOf } from '../utils';
import { useAiSetup } from './use-ai-setup';

type Current = { id: string; messages: AirportMessage[]; isOwner: boolean; failure?: ErrorCode };

const newConversation = (): Current => ({ id: crypto.randomUUID(), messages: [], isOwner: true });
const loadConversation = (id: string) => openSaved({ id, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }).catch(() => UNEXPECTED_FAILURE);

const transport = new DefaultChatTransport<AirportMessage>({
  prepareSendMessagesRequest: ({ id, messages }) => {
    const question = messages.findLast(({ role }) => role === 'user');
    return { body: { id, question: question && { id: question.id, text: textOf(question) } } };
  },
});

export function useAirportConversations(saved: ActionResult<ConversationSummary[]>) {
  const ai = useAiSetup();
  const [conversations, setConversations] = useState(saved.ok ? saved.data : []);
  const [current, setCurrent] = useState(newConversation);
  const [exampleQuestion, setExampleQuestion] = useState<string | null>(null);
  const requestedId = useRef<string | null>(null);
  const shownId = useRef<string | null>(null);

  const chat = useChat<AirportMessage>({
    id: current.id,
    messages: current.messages,
    transport,
    throttle: chatSettings.answerStream.updateEveryMs,
    onFinish: ({ message, isError }) => {
      if (!isError && !message.parts.some(asksForKey)) void showSavedDetails(current.id);
    },
  });
  const { messages, status, sendMessage, setMessages, regenerate } = chat;
  const answering = status === 'submitted' || status === 'streaming';

  const showSavedDetails = async (id: string) => {
    const result = await loadConversation(id);
    if (!result.ok) return;
    const details = new Map(result.data.messages.map((message) => [message.id, message.metadata]));
    setMessages((list) => list.map((message) => ({ ...message, metadata: details.get(message.id) })));
  };

  const showTitle = (id: string, title: string) =>
    setConversations((list) => list.map((conversation) => (conversation.id === id ? { ...conversation, title } : conversation)));

  const ask = useCallback(
    (text: string) => {
      if (messages.length === 0) setConversations((list) => [{ id: current.id, title: text, visibility: 'private' }, ...list]);
      setMessages(withoutKeyRequest);
      void sendMessage({ text });
    },
    [current.id, messages.length, sendMessage, setMessages],
  );

  const editQuestion = (messageId: string, text: string) => {
    if (messages[0].id === messageId) showTitle(current.id, text);
    void sendMessage({ text, messageId });
  };

  const answerAgain = () => void regenerate();

  useEffect(() => {
    if (!exampleQuestion) return;
    ask(exampleQuestion);
    setExampleQuestion(null);
  }, [exampleQuestion, ask]);

  const startNew = useCallback(() => {
    requestedId.current = null;
    setCurrent(newConversation());
  }, []);

  const openConversation = useCallback(async (id: string) => {
    requestedId.current = id;
    const result = await loadConversation(id);
    if (requestedId.current !== id) return;
    setCurrent(result.ok ? { id, ...result.data } : { id, messages: [], isOwner: false, failure: result.code });
  }, []);

  const askInNewConversation = (question: string) => {
    startNew();
    setExampleQuestion(question);
  };

  const answerWithKey = (providerName: string) => {
    setMessages((list) => withSavedKey(list, providerName));
    void sendMessage();
  };

  const showVisibility = (id: string, visibility: Visibility) =>
    setConversations((list) => list.map((conversation) => (conversation.id === id ? { ...conversation, visibility } : conversation)));

  const removeConversation = (id: string) => {
    setConversations((list) => list.filter((conversation) => conversation.id !== id));
    if (id === current.id) startNew();
  };

  return {
    chat, answering, conversations, listFailure: saved.ok ? undefined : saved.code, conversationId: current.id, isOwner: current.isOwner, failure: current.failure, shownId,
    ask, editQuestion, answerAgain, openConversation, startNew, askInNewConversation, answerWithKey, showVisibility, removeConversation, ai,
  };
}

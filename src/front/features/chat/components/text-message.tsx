import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Bubble, BubbleContent } from '@/front/components/ui/bubble';
import { CodeBlock } from './code-block';

export function TextMessage({ text, fromUser }: { text: string; fromUser: boolean }) {
  return (
    <Bubble variant={fromUser ? 'default' : 'ghost'}>
      <BubbleContent className="text-base">
        {fromUser ? text : <div className="markdown"><Markdown remarkPlugins={[remarkGfm]} components={{ pre: CodeBlock }}>{text}</Markdown></div>}
      </BubbleContent>
    </Bubble>
  );
}

import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Bubble, BubbleContent } from '@/front/components/ui/bubble';
import { cn } from '@/front/lib/utils';
import { SURFACE } from '../constants';
import { CodeBlock } from './code-block';

export function TextMessage({ text }: { text: string }) {
  return (
    <Bubble variant="ghost">
      <BubbleContent className="border-0 text-base">
        <div className={cn('markdown', SURFACE)}><Markdown remarkPlugins={[remarkGfm]} components={{ pre: CodeBlock }}>{text}</Markdown></div>
      </BubbleContent>
    </Bubble>
  );
}

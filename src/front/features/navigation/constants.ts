import { CHAT_PATH, HOME_PATH, HOW_IT_WORKS_PATH } from '@/common/data/site-constants';
import messages from '@/common/messages/en.json';

export const TABS = [
  { href: HOME_PATH, label: messages.common.tabs.home },
  { href: CHAT_PATH, label: messages.common.tabs.chat },
  { href: HOW_IT_WORKS_PATH, label: messages.common.tabs.howItWorks },
];

import { siteSettings } from '@/common/data/config';
import messages from '@/common/messages/en.json';

export const TABS = [
  { href: siteSettings.home.path, label: messages.common.tabs.home },
  { href: siteSettings.chat.path, label: messages.common.tabs.chat },
  { href: siteSettings.howItWorks.path, label: messages.common.tabs.howItWorks },
];

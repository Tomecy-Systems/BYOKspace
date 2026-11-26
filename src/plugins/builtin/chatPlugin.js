import PartnerChat from '../../components/PartnerChat';
import { t as i18nT } from '../../i18n/index.js';

export const chatPlugin = {
  id: 'com.byokspace.chat',
  name: i18nT('plugins.core.chat.name'),
  version: '1.0.0',
  author: 'Byokspace Core',
  description: i18nT('plugins.core.chat.description'),
  icon: 'BrainCircuit',
  isCore: true,
  permissions: ['ui:stage', 'chat:commands', 'chat:context', 'ai:invoke', 'storage'],
  activate(api) {
    return api.ui.registerStageTab({
      id: 'chat',
      title: i18nT('plugins.core.chat.tabTitle'),
      titleKey: 'plugins.core.chat.tabTitle',
      icon: 'BrainCircuit',
      order: 10,
      activeGradient: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm',
      colorClass: 'text-blue-300',
      component: PartnerChat
    });
  }
};

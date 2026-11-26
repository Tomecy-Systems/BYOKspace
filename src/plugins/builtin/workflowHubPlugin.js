import WorkflowStudioView from '../workflow-hub/components/WorkflowStudioView';
import { pluginBus } from '../pluginBus';
import { t as i18nT } from '../../i18n/index.js';

export const workflowHubPlugin = {
  id: 'com.byokspace.workflow-hub',
  name: 'Workflow Hub (ByokFlow)',
  version: '1.0.0',
  author: 'Byokspace Core',
  description: i18nT('plugins.core.workflowHub.description'),
  icon: 'Workflow',
  isCore: true,
  permissions: [
    'ui:stage',
    'workspace:read',
    'workspace:write',
    'storage',
    'chat:commands'
  ],
  activate(api) {
    const unregTab = api.ui.registerStageTab({
      id: 'workflows',
      title: i18nT('plugins.core.workflowHub.tabTitle'),
      titleKey: 'plugins.core.workflowHub.tabTitle',
      icon: 'Workflow',
      order: 25,
      activeGradient: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm',
      colorClass: 'text-emerald-300',
      component: WorkflowStudioView
    });

    let unregSlash = () => {};
    if (api.chat?.registerSlashCommand) {
      unregSlash = api.chat.registerSlashCommand({
        name: 'workflow',
        description: i18nT('plugins.core.workflowHub.slashDesc'),
        execute: async (args) => {
          pluginBus.emit('stage:selectTab', 'workflows');
          pluginBus.emit('workflow:openCreator', { prompt: args || '' });
          return args && args.trim()
            ? i18nT('plugins.core.workflowHub.slashOpenedWithPrompt', { prompt: args.trim() })
            : i18nT('plugins.core.workflowHub.slashOpened');
        }
      }) || (() => {});
    }

    return () => {
      unregTab?.();
      unregSlash?.();
    };
  }
};

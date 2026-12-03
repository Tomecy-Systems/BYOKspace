import { chatPlugin } from './chatPlugin';
import { imageStudioPlugin } from './imageStudioPlugin';
import { voiceStudioPlugin } from './voiceStudioPlugin';
import { videoStudioPlugin } from './videoStudioPlugin';
import { musicStudioPlugin } from './musicStudioPlugin';
import { workflowHubPlugin } from './workflowHubPlugin';

export {
  chatPlugin,
  imageStudioPlugin,
  voiceStudioPlugin,
  videoStudioPlugin,
  musicStudioPlugin,
  workflowHubPlugin
};

export const BUILTIN_CORE_PLUGINS = [
  chatPlugin,
  imageStudioPlugin,
  voiceStudioPlugin,
  videoStudioPlugin,
  musicStudioPlugin,
  workflowHubPlugin
];

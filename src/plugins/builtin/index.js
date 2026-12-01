import { chatPlugin } from './chatPlugin';
import { imageStudioPlugin } from './imageStudioPlugin';
import { voiceStudioPlugin } from './voiceStudioPlugin';
import { videoStudioPlugin } from './videoStudioPlugin';
import { musicStudioPlugin } from './musicStudioPlugin';
import { musicMetadataEditorPlugin } from './musicMetadataEditorPlugin';
import { workflowHubPlugin } from './workflowHubPlugin';

export {
  chatPlugin,
  imageStudioPlugin,
  voiceStudioPlugin,
  videoStudioPlugin,
  musicStudioPlugin,
  musicMetadataEditorPlugin,
  workflowHubPlugin
};

export const BUILTIN_CORE_PLUGINS = [
  chatPlugin,
  imageStudioPlugin,
  voiceStudioPlugin,
  videoStudioPlugin,
  musicStudioPlugin,
  musicMetadataEditorPlugin,
  workflowHubPlugin
];

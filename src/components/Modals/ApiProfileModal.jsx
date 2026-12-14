import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import { testProviderConnection } from '../../utils/api';
import SearchableSelect from '../SearchableSelect';
import { ModelInspectorContent } from './ModelInspectorModal';
import {
  X,
  Key,
  Globe,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  ExternalLink,
  Eye,
  EyeOff,
  Zap,
  Check,
  ArrowRight,
  ArrowLeft,
  Image as ImageIcon,
  MessageSquare,
  ShieldCheck,
  Layers
} from 'lucide-react';

export const PROVIDER_OPTIONS = [
  {
    id: 'kie',
    name: 'Kie.ai',
    tag: 'All-in-One Gateway',
    icon: '✨',
    endpoint: 'https://api.kie.ai/openai/v1/chat/completions',
    imgEndpoint: 'https://api.kie.ai/api/v1/jobs/createTask',
    defaultModel: 'gpt-5-2',
    defaultImgModel: '4o-image-api',
    defaultCapabilities: ['chat', 'image', 'audio', 'video', 'music'],
    docsUrl: 'https://kie.ai/api-key',
    keyHint: 'Deinen persönlichen Kie.ai API-Key findest du auf kie.ai/api-key.'
  },
  {
    id: 'requesty',
    name: 'Requesty',
    tag: 'LLM & Code Router',
    icon: '🚀',
    endpoint: 'https://router.requesty.ai/v1/chat/completions',
    imgEndpoint: 'https://router.requesty.ai/v1/images/generations',
    defaultModel: 'openai/gpt-6.1-terra',
    defaultImgModel: '4o-image-api',
    defaultCapabilities: ['chat', 'image'],
    docsUrl: 'https://requesty.ai',
    keyHint: 'Deinen Requesty API-Key findest du im Requesty Dashboard.'
  },
  {
    id: 'openai',
    name: 'OpenAI',
    tag: 'OpenAI Cloud',
    icon: '🤖',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    imgEndpoint: 'https://api.openai.com/v1/images/generations',
    defaultModel: 'gpt-4o',
    defaultImgModel: 'dall-e-3',
    defaultCapabilities: ['chat', 'image', 'audio'],
    docsUrl: 'https://platform.openai.com/api-keys',
    keyHint: 'OpenAI API-Key (sk-...)'
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    tag: 'Claude Cloud',
    icon: '🎭',
    endpoint: 'https://api.anthropic.com/v1/messages',
    imgEndpoint: '',
    defaultModel: 'claude-3-7-sonnet',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://console.anthropic.com',
    keyHint: 'Anthropic API-Key (sk-ant-...)'
  },
  {
    id: 'mwapi',
    name: 'MWAPI',
    tag: 'Claude / Multi-LLM Gateway',
    icon: '🔌',
    endpoint: 'https://api.mwapi.dev/v1/messages',
    imgEndpoint: '',
    defaultModel: 'claude-3-7-sonnet',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://mwapi.dev',
    keyHint: 'MWAPI API-Key aus deinem mwapi.dev Dashboard.'
  },
  {
    id: 'gemini',
    name: 'Google (Gemini API / Vertex AI)',
    tag: 'Empfohlen • Native Audio & Vision',
    icon: '✨',
    endpoint: 'https://generativelanguage.googleapis.com',
    imgEndpoint: '',
    defaultModel: 'gemini-3.6-flash',
    defaultImgModel: 'imagen-3.0-generate-002',
    defaultCapabilities: ['chat', 'audio', 'image', 'video'],
    docsUrl: 'https://aistudio.google.com/app/apikey',
    keyHint: 'Google AI Studio / Gemini API-Key (AIzaSy...) oder Vertex AI Endpoint.'
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    tag: 'EU AI • Codestral & Large',
    icon: '🌬️',
    endpoint: 'https://api.mistral.ai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'mistral-large-latest',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'embeddings'],
    docsUrl: 'https://console.mistral.ai/api-keys',
    keyHint: 'Mistral AI API-Key aus der Mistral Console (console.mistral.ai).'
  },
  {
    id: 'xai',
    name: 'xAI',
    tag: 'Grok Models',
    icon: '𝕏',
    endpoint: 'https://api.x.ai/v1/chat/completions',
    imgEndpoint: 'https://api.x.ai/v1/images/generations',
    defaultModel: 'grok-3',
    defaultImgModel: 'grok-2-image',
    defaultCapabilities: ['chat', 'image'],
    docsUrl: 'https://console.x.ai',
    keyHint: 'xAI API-Key aus der xAI Console (xai-...).'
  },
  {
    id: 'cohere',
    name: 'Cohere',
    tag: 'Command & Embed',
    icon: '🧬',
    endpoint: 'https://api.cohere.com/compatibility/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'command-a-03-2025',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'embeddings'],
    docsUrl: 'https://dashboard.cohere.com/api-keys',
    keyHint: 'Cohere API-Key aus dem Cohere Dashboard.'
  },
  {
    id: 'bedrock',
    name: 'Amazon Bedrock',
    tag: 'AWS Enterprise AI',
    icon: '☁️',
    endpoint: 'https://bedrock-runtime.us-east-1.amazonaws.com',
    imgEndpoint: '',
    defaultModel: 'anthropic.claude-3-7-sonnet-20250219-v1:0',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'image', 'embeddings'],
    docsUrl: 'https://console.aws.amazon.com/bedrock',
    keyHint: 'AWS Bedrock API-Key / Gateway-Token oder IAM-Proxy.'
  },
  {
    id: 'azure',
    name: 'Microsoft Azure AI',
    tag: 'Azure OpenAI & Foundry',
    icon: '🔷',
    endpoint: 'https://{RESOURCE_NAME}.openai.azure.com/openai/deployments/{DEPLOYMENT_ID}/chat/completions?api-version=2024-10-21',
    imgEndpoint: '',
    defaultModel: 'gpt-4o',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'image', 'audio', 'embeddings'],
    docsUrl: 'https://portal.azure.com',
    keyHint: 'Azure AI Foundry / OpenAI API-Key. Ersetze {RESOURCE_NAME} & {DEPLOYMENT_ID} in der URL.'
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    tag: 'Multi-LLM Hub',
    icon: '🌐',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'anthropic/claude-3.5-sonnet',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://openrouter.ai/keys',
    keyHint: 'OpenRouter API-Key (sk-or-...)'
  },
  {
    id: 'llmsrelay',
    name: 'LLMsRelay',
    tag: 'Claude & OpenAI Gateway',
    icon: '🔁',
    endpoint: 'https://api.llmsrelay.com/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'claude-sonnet-5',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://llmsrelay.com',
    keyHint: 'LLMsRelay API-Key (sk-cs4-...) aus deinem LLMsRelay Dashboard.'
  },
  {
    id: '1min-ai',
    name: '1min.AI',
    tag: 'All-in-One AI Hub',
    icon: '⚡',
    endpoint: 'https://api.1min.ai/openai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'gpt-4o-mini',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://docs.1min.ai/docs/api',
    keyHint: '1min.AI API-Key (für OpenAI-kompatiblen /openai/v1 Endpunkt)'
  },
  {
    id: 'together',
    name: 'Together AI',
    tag: 'Open-Weights Cloud',
    icon: '🤝',
    endpoint: 'https://api.together.xyz/v1/chat/completions',
    imgEndpoint: 'https://api.together.xyz/v1/images/generations',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    defaultImgModel: 'black-forest-labs/FLUX.1-schnell',
    defaultCapabilities: ['chat', 'image', 'embeddings'],
    docsUrl: 'https://api.together.xyz/settings/api-keys',
    keyHint: 'Together AI API-Key aus den Together Settings.'
  },
  {
    id: 'groq',
    name: 'Groq',
    tag: 'High-Speed LPU',
    icon: '⚡',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'llama-3.3-70b-versatile',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'audio'],
    docsUrl: 'https://console.groq.com/keys',
    keyHint: 'Groq API-Key aus der Groq Cloud Console (console.groq.com).'
  },
  {
    id: 'fireworks',
    name: 'Fireworks AI',
    tag: 'Fast Inference',
    icon: '🎆',
    endpoint: 'https://api.fireworks.ai/inference/v1/chat/completions',
    imgEndpoint: 'https://api.fireworks.ai/inference/v1/workflows/accounts/fireworks/models/flux-1-dev-fp8/text_to_image',
    defaultModel: 'accounts/fireworks/models/llama-v3p3-70b-instruct',
    defaultImgModel: 'flux-1-dev-fp8',
    defaultCapabilities: ['chat', 'image', 'embeddings'],
    docsUrl: 'https://fireworks.ai/account/api-keys',
    keyHint: 'Fireworks AI API-Key (fw_...) aus deinem Fireworks Account.'
  },
  {
    id: 'huggingface',
    name: 'Hugging Face',
    tag: 'Inference Providers',
    icon: '🤗',
    endpoint: 'https://router.huggingface.co/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'image', 'audio', 'embeddings'],
    docsUrl: 'https://huggingface.co/settings/tokens',
    keyHint: 'Hugging Face User Access Token (hf_...).'
  },
  {
    id: 'nvidia',
    name: 'NVIDIA NIM (build.nvidia.com)',
    tag: 'NIM Inference Cloud',
    icon: '🟩',
    endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'meta/llama-3.3-70b-instruct',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'embeddings'],
    docsUrl: 'https://build.nvidia.com',
    keyHint: 'NVIDIA API-Key (nvapi-...) von build.nvidia.com.'
  },
  {
    id: 'replicate',
    name: 'Replicate',
    tag: 'Cloud Model Hosting & Stems',
    icon: '⚡',
    endpoint: 'https://api.replicate.com/v1/predictions',
    imgEndpoint: '',
    defaultModel: 'cjwbw/demucs',
    defaultImgModel: '',
    defaultCapabilities: ['stems', 'image', 'video', 'audio'],
    docsUrl: 'https://replicate.com/account/api-tokens',
    keyHint: 'Replicate API-Token (r8_...)'
  },
  {
    id: 'fal',
    name: 'fal.ai',
    tag: 'Media & Diffusion Cloud',
    icon: '🎨',
    endpoint: 'https://fal.run/fal-ai/flux/dev',
    imgEndpoint: 'https://fal.run/fal-ai/flux/dev',
    defaultModel: 'fal-ai/flux/dev',
    defaultImgModel: 'fal-ai/flux/dev',
    defaultCapabilities: ['image', 'video', 'audio', 'music'],
    docsUrl: 'https://fal.ai/dashboard/keys',
    keyHint: 'fal.ai API-Key (key_id:key_secret) aus dem fal.ai Dashboard.'
  },
  {
    id: 'elevenlabs',
    name: 'ElevenLabs',
    tag: 'KI-Voice & Cloning',
    icon: '🎙️',
    endpoint: 'https://api.elevenlabs.io/v1/text-to-speech',
    imgEndpoint: '',
    defaultModel: 'eleven_multilingual_v2',
    defaultImgModel: '',
    defaultCapabilities: ['audio'],
    docsUrl: 'https://elevenlabs.io/app/settings/api-keys',
    keyHint: 'ElevenLabs API-Key (xi-api-key) aus deinem ElevenLabs Dashboard.'
  },
  {
    id: 'deepgram',
    name: 'Deepgram',
    tag: 'Speech-to-Text & Voice',
    icon: '🔊',
    endpoint: 'https://api.deepgram.com/v1/listen',
    imgEndpoint: '',
    defaultModel: 'nova-3',
    defaultImgModel: '',
    defaultCapabilities: ['audio'],
    docsUrl: 'https://console.deepgram.com',
    keyHint: 'Deepgram API-Key aus der Deepgram Console.'
  },
  {
    id: 'portkey',
    name: 'Portkey',
    tag: 'AI Gateway & Observability',
    icon: '🗝️',
    endpoint: 'https://api.portkey.ai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'gpt-4o',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'embeddings'],
    docsUrl: 'https://app.portkey.ai',
    keyHint: 'Portkey API-Key aus app.portkey.ai.'
  },
  {
    id: 'vercel',
    name: 'Vercel AI Gateway',
    tag: 'Unified AI Gateway',
    icon: '▲',
    endpoint: 'https://ai-gateway.vercel.sh/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'openai/gpt-4o',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'embeddings'],
    docsUrl: 'https://vercel.com/docs/ai-gateway',
    keyHint: 'Vercel AI Gateway API-Key oder OIDC-Token.'
  },
  {
    id: 'litellm',
    name: 'LiteLLM',
    tag: 'OpenAI-Proxy & Gateway',
    icon: '🔗',
    endpoint: 'http://localhost:4000/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'gpt-4o',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'image', 'embeddings'],
    docsUrl: 'https://docs.litellm.ai',
    keyHint: 'LiteLLM Master/Virtual Key (Standard-Port lokal: 4000).'
  },
  {
    id: 'inferall',
    name: 'InferAll',
    tag: 'LLM Inference Gateway',
    icon: '🧠',
    endpoint: 'https://api.inferall.com/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'gpt-4o',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://inferall.com',
    keyHint: 'InferAll API-Key aus deinem InferAll Dashboard.'
  },
  {
    id: 'innogpt',
    name: 'innoGPT',
    tag: 'DSGVO / Enterprise Gateway',
    icon: '🛡️',
    endpoint: 'https://api.innogpt.de/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'gpt-4o',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://innogpt.de',
    keyHint: 'innoGPT API-Key aus deinem innoGPT Workspace.'
  },
  {
    id: 'perplexity',
    name: 'Perplexity API',
    tag: 'Online Search & Sonar',
    icon: '🔍',
    endpoint: 'https://api.perplexity.ai/chat/completions',
    imgEndpoint: '',
    defaultModel: 'sonar-pro',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://www.perplexity.ai/settings/api',
    keyHint: 'Perplexity API-Key (pplx-...) aus den Perplexity API Settings.'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek API',
    tag: 'DeepSeek Cloud',
    icon: '🐋',
    endpoint: 'https://api.deepseek.com/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'deepseek-chat',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://platform.deepseek.com',
    keyHint: 'DeepSeek API-Key aus der DeepSeek Platform.'
  },
  {
    id: 'sambanova',
    name: 'SambaNova Cloud',
    tag: 'Ultra-Fast RDU',
    icon: '⚙️',
    endpoint: 'https://api.sambanova.ai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'Meta-Llama-3.3-70B-Instruct',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://cloud.sambanova.ai/apis',
    keyHint: 'SambaNova Cloud API-Key aus cloud.sambanova.ai.'
  },
  {
    id: 'cerebras',
    name: 'Cerebras Inference',
    tag: 'Wafer-Scale Speed',
    icon: '🔥',
    endpoint: 'https://api.cerebras.ai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'llama-3.3-70b',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://cloud.cerebras.ai',
    keyHint: 'Cerebras API-Key (csk-...) aus cloud.cerebras.ai.'
  },
  {
    id: 'baseten',
    name: 'Baseten',
    tag: 'Serverless Model APIs',
    icon: '🧱',
    endpoint: 'https://inference.baseten.co/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'deepseek-ai/DeepSeek-V3',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'image'],
    docsUrl: 'https://app.baseten.co/settings/api_keys',
    keyHint: 'Baseten API-Key aus deinem Baseten Workspace.'
  },
  {
    id: 'anyscale',
    name: 'Anyscale',
    tag: 'Ray Endpoints',
    icon: '📡',
    endpoint: 'https://api.endpoints.anyscale.com/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'meta-llama/Meta-Llama-3.1-70B-Instruct',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'embeddings'],
    docsUrl: 'https://app.endpoints.anyscale.com',
    keyHint: 'Anyscale Endpoints API-Key (esecret_...).'
  },
  {
    id: 'octoai',
    name: 'OctoAI',
    tag: 'Fast GenAI Cloud',
    icon: '🐙',
    endpoint: 'https://text.octoai.run/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'meta-llama-3.1-70b-instruct',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'image'],
    docsUrl: 'https://octo.ai',
    keyHint: 'OctoAI API-Token aus deinem OctoAI Dashboard.'
  },
  {
    id: 'lepton',
    name: 'Lepton AI',
    tag: 'Cloud AI Endpoints',
    icon: '⚛️',
    endpoint: 'https://llama3-3-70b.lepton.run/api/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'llama3-3-70b',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'image'],
    docsUrl: 'https://dashboard.lepton.ai',
    keyHint: 'Lepton AI Workspace Token aus dashboard.lepton.ai.'
  },
  {
    id: 'edenai',
    name: 'Eden AI',
    tag: 'Multi-Provider API',
    icon: '🌿',
    endpoint: 'https://api.edenai.run/v2/llm/chat',
    imgEndpoint: 'https://api.edenai.run/v2/image/generation',
    defaultModel: 'openai/gpt-4o',
    defaultImgModel: 'openai/dall-e-3',
    defaultCapabilities: ['chat', 'image', 'audio', 'video'],
    docsUrl: 'https://app.edenai.run/user/register',
    keyHint: 'Eden AI API-Key (Bearer Token) aus app.edenai.run.'
  },
  {
    id: 'helicone',
    name: 'Helicone',
    tag: 'AI Gateway & Logging',
    icon: '🚁',
    endpoint: 'https://ai-gateway.helicone.ai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'gpt-4o',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://us.helicone.ai/developer',
    keyHint: 'Helicone API-Key (sk-helicone-...) aus deinem Helicone Dashboard.'
  },
  {
    id: 'martian',
    name: 'Martian',
    tag: 'Model Router',
    icon: '🪐',
    endpoint: 'https://withmartian.com/api/openai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'router',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://withmartian.com',
    keyHint: 'Martian API-Key aus deinem Martian Account.'
  },
  {
    id: 'unify',
    name: 'Unify',
    tag: 'Dynamic LLM Router',
    icon: '🔀',
    endpoint: 'https://api.unify.ai/v0/chat/completions',
    imgEndpoint: '',
    defaultModel: 'gpt-4o@openai',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://unify.ai/dashboard',
    keyHint: 'Unify API-Key aus unify.ai/dashboard.'
  },
  {
    id: 'kong',
    name: 'Kong AI Gateway',
    tag: 'Enterprise API Gateway',
    icon: '🦍',
    endpoint: 'http://localhost:8000/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'gpt-4o',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://docs.konghq.com/hub/kong-inc/ai-proxy/',
    keyHint: 'Kong AI Gateway Proxy-URL & API-Key / Auth-Header.'
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare Workers AI',
    tag: 'Edge Inference',
    icon: '🌩️',
    endpoint: 'https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/ai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'image', 'embeddings'],
    docsUrl: 'https://dash.cloudflare.com/profile/api-tokens',
    keyHint: 'Cloudflare API-Token mit Workers AI Berechtigung. Ersetze {ACCOUNT_ID} in der URL.'
  },
  {
    id: 'databricks',
    name: 'Databricks Mosaic AI',
    tag: 'Model Serving',
    icon: '🧱',
    endpoint: 'https://{WORKSPACE_URL}/serving-endpoints/{ENDPOINT_NAME}/invocations',
    imgEndpoint: '',
    defaultModel: 'databricks-meta-llama-3-3-70b-instruct',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'embeddings'],
    docsUrl: 'https://docs.databricks.com/en/machine-learning/foundation-models/',
    keyHint: 'Databricks Personal Access Token (dapi...) & Workspace-URL in der Endpoint-URL.'
  },
  {
    id: 'scaleway',
    name: 'Scaleway Generative APIs',
    tag: 'EU Sovereign Cloud',
    icon: '🇪🇺',
    endpoint: 'https://api.scaleway.ai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'llama-3.3-70b-instruct',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'embeddings'],
    docsUrl: 'https://console.scaleway.com/iam/api-keys',
    keyHint: 'Scaleway IAM Secret Key aus der Scaleway Console.'
  },
  {
    id: 'alephalpha',
    name: 'Aleph Alpha',
    tag: 'Sovereign EU AI',
    icon: '🏛️',
    endpoint: 'https://api.aleph-alpha.com/complete',
    imgEndpoint: '',
    defaultModel: 'luminous-extended',
    defaultImgModel: '',
    defaultCapabilities: ['chat', 'embeddings'],
    docsUrl: 'https://app.aleph-alpha.com/profile',
    keyHint: 'Aleph Alpha API-Token aus app.aleph-alpha.com.'
  },
  {
    id: 'runway',
    name: 'Runway API',
    tag: 'Gen-4 Video & Image',
    icon: '🎬',
    endpoint: 'https://api.dev.runwayml.com/v1/image_to_video',
    imgEndpoint: '',
    defaultModel: 'gen4_turbo',
    defaultImgModel: '',
    defaultCapabilities: ['video', 'image'],
    docsUrl: 'https://dev.runwayml.com',
    keyHint: 'Runway Developer API-Key (key_...) aus dev.runwayml.com.'
  },
  {
    id: 'stability',
    name: 'Stability AI',
    tag: 'Stable Diffusion & Video',
    icon: '🖼️',
    endpoint: 'https://api.stability.ai/v2beta/stable-image/generate/core',
    imgEndpoint: 'https://api.stability.ai/v2beta/stable-image/generate/core',
    defaultModel: 'sd3.5-large',
    defaultImgModel: 'sd3.5-large',
    defaultCapabilities: ['image', 'video'],
    docsUrl: 'https://platform.stability.ai/account/keys',
    keyHint: 'Stability AI API-Key (sk-...) aus platform.stability.ai.'
  },
  {
    id: 'assemblyai',
    name: 'AssemblyAI',
    tag: 'Audio Intelligence & STT',
    icon: '🎧',
    endpoint: 'https://api.assemblyai.com/v2/transcript',
    imgEndpoint: '',
    defaultModel: 'universal-2',
    defaultImgModel: '',
    defaultCapabilities: ['audio'],
    docsUrl: 'https://www.assemblyai.com/app/account',
    keyHint: 'AssemblyAI API-Key aus deinem AssemblyAI Dashboard.'
  },
  {
    id: 'ollama',
    name: 'Ollama (Lokal)',
    tag: 'Lokale Ausführung',
    icon: '🦙',
    endpoint: 'http://localhost:11434/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'llama3.3',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://ollama.com',
    keyHint: 'Kein API-Key erforderlich (Standard: http://localhost:11434).'
  },
  {
    id: 'ollama-cloud',
    name: 'Ollama Cloud',
    tag: 'Ollama Hosted API',
    icon: '🦙',
    endpoint: 'https://ollama.com/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'gpt-oss:120b',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://ollama.com/settings/keys',
    keyHint: 'Ollama Cloud API-Key aus ollama.com/settings/keys.'
  },
  {
    id: 'lmstudio',
    name: 'LM Studio (Lokal)',
    tag: 'Lokale Ausführung',
    icon: '💻',
    endpoint: 'http://localhost:1234/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'local-model',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://lmstudio.ai',
    keyHint: 'Kein API-Key erforderlich (Standard: http://localhost:1234).'
  },
  {
    id: 'opencode',
    name: 'OpenCode Inference API',
    tag: 'OpenCode Console',
    icon: '⚡',
    endpoint: 'https://opencode.ai/inference/openai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'glm-5.3',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://opencode.ai/docs/console/api/inference',
    keyHint: 'OpenCode Console API-Key (oc_sk_...) aus opencode.ai/docs/console/api/inference.'
  },
  {
    id: 'orcarouter',
    name: 'OrcaRouter',
    tag: 'Adaptive Multi-LLM Router',
    icon: '🐋',
    endpoint: 'https://api.orcarouter.ai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'orcarouter/auto',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: 'https://orcarouter.ai',
    keyHint: 'OrcaRouter API-Key aus deinem OrcaRouter Dashboard (orcarouter.ai).'
  },
  {
    id: 'demucs',
    name: 'Demucs / UVR API (Lokal oder Server)',
    tag: 'Stem Separation API',
    icon: '🎛️',
    endpoint: 'http://localhost:8000/api/v1/separate',
    imgEndpoint: '',
    defaultModel: 'htdemucs',
    defaultImgModel: '',
    defaultCapabilities: ['stems'],
    docsUrl: 'https://github.com/facebookresearch/demucs',
    keyHint: 'Optionaler API-Key (Bearer Token) für deinen Demucs Server.'
  },
  {
    id: 'custom',
    name: 'Custom / Eigener Endpoint',
    tag: 'OpenAI-kompatibel',
    icon: '🛠️',
    endpoint: 'https://router.requesty.ai/v1/chat/completions',
    imgEndpoint: '',
    defaultModel: 'gpt-4o',
    defaultImgModel: '',
    defaultCapabilities: ['chat'],
    docsUrl: '',
    keyHint: 'API-Key für deinen benutzerdefinierten Endpunkt.'
  }
];

export const PROVIDER_MODEL_PRESETS = {
  gemini: [
    { value: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash', sublabel: 'Neueste Generation (GA) • Flaggschiff Speed & Audio/Vision' , sublabelKey: 'services.apiProfile.modelSublabels.gemini38'},
    { value: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash', sublabel: 'Leistungsstark & detailreich für Audio & Vision' , sublabelKey: 'services.apiProfile.modelSublabels.gemini36'},
    { value: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash', sublabel: 'Klassisches Modell' , sublabelKey: 'services.apiProfile.modelSublabels.gemini15Flash'},
    { value: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro', sublabel: 'Klassisches Pro-Modell mit großem Kontext' , sublabelKey: 'services.apiProfile.modelSublabels.gemini15Pro'}
  ],
  openai: [
    { value: 'gpt-4o', label: 'GPT-4o', sublabel: 'Flaggschiff Omni Multimodal (Text, Bild, Audio)' , sublabelKey: 'services.apiProfile.modelSublabels.gpt4o'},
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini', sublabel: 'Schnell, günstig & hocheffizient' , sublabelKey: 'services.apiProfile.modelSublabels.gpt4oMini'},
    { value: 'gpt-4o-audio-preview', label: 'GPT-4o Audio Preview', sublabel: 'Spezialisiert auf direktes Audio-Hören' , sublabelKey: 'services.apiProfile.modelSublabels.gpt4oAudio'},
    { value: 'o3-mini', label: 'o3-mini', sublabel: 'High-Speed Reasoning Modell' , sublabelKey: 'services.apiProfile.modelSublabels.o3Mini'},
    { value: 'o1', label: 'o1', sublabel: 'Deep Thinking & Logik' , sublabelKey: 'services.apiProfile.modelSublabels.o1'}
  ],
  anthropic: [
    { value: 'claude-3-7-sonnet', label: 'Claude 3.7 Sonnet', sublabel: 'Modernste Hybrid Reasoning & Code-Architektur' , sublabelKey: 'services.apiProfile.modelSublabels.claude37'},
    { value: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet', sublabel: 'Exzellent für Code & System-Architektur' , sublabelKey: 'services.apiProfile.modelSublabels.claude35Sonnet'},
    { value: 'claude-3-5-haiku', label: 'Claude 3.5 Haiku', sublabel: 'Ultraschnell & kompakt' , sublabelKey: 'services.apiProfile.modelSublabels.claude35Haiku'}
  ],
  mwapi: [
    { value: 'claude-3-7-sonnet', label: 'Claude 3.7 Sonnet', sublabel: 'Über MWAPI Gateway' },
    { value: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet', sublabel: 'Über MWAPI Gateway' },
    { value: 'claude-3-5-haiku', label: 'Claude 3.5 Haiku', sublabel: 'Schnell & kompakt über MWAPI' }
  ],
  kie: [
    { value: 'gpt-6.2-sol', label: 'GPT-6.2 Sol', sublabel: 'Neuestes Hochleistungs-Modell auf Kie.ai' , sublabelKey: 'services.apiProfile.modelSublabels.gpt62Sol'},
    { value: 'gpt-6.1-sol', label: 'GPT-6.1 Sol', sublabel: 'Ausgewogenes Reasoning & Coding' , sublabelKey: 'services.apiProfile.modelSublabels.gpt61Sol'},
    { value: 'gpt-6.1-terra', label: 'GPT-6.1 Terra', sublabel: 'Schneller Durchsatz' , sublabelKey: 'services.apiProfile.modelSublabels.gpt61Terra'},
    { value: 'gpt-5-2', label: 'GPT-5.2', sublabel: 'Kie.ai Allround-Modell' , sublabelKey: 'services.apiProfile.modelSublabels.gpt52'}
  ],
  groq: [
    { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile', sublabel: 'Extrem schnell auf Groq LPU' , sublabelKey: 'services.apiProfile.modelSublabels.llama33Groq'},
    { value: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant', sublabel: 'Blitzschnell für einfache Abfragen' , sublabelKey: 'services.apiProfile.modelSublabels.llama31Groq'},
    { value: 'whisper-large-v3', label: 'Whisper Large v3', sublabel: 'Audio-Transkription & Analyse auf Groq' , sublabelKey: 'services.apiProfile.modelSublabels.whisperGroq'},
    { value: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B (32k)', sublabel: 'Großes Kontextfenster' , sublabelKey: 'services.apiProfile.modelSublabels.mixtralGroq'}
  ],
  deepseek: [
    { value: 'deepseek-chat', label: 'DeepSeek Chat (V3)', sublabel: 'Starkes Allround- und Coding-Modell' , sublabelKey: 'services.apiProfile.modelSublabels.deepseekChat'},
    { value: 'deepseek-reasoner', label: 'DeepSeek Reasoner (R1)', sublabel: 'Offenes Reasoning- & Denkmodell' , sublabelKey: 'services.apiProfile.modelSublabels.deepseekReasoner'}
  ],
  requesty: [
    { value: 'openai/gpt-6.1-terra', label: 'GPT-6.1 Terra', sublabel: 'Requesty Router Standard' },
    { value: 'anthropic/claude-3.5-sonnet', label: 'Claude 3.5 Sonnet', sublabel: 'Über Requesty Router' },
    { value: 'vertex/gemini-4-argon', label: 'Gemini 4 Argon', sublabel: 'Vertex Route über Requesty' },
    { value: 'openai/gpt-4o-audio-preview', label: 'GPT-4o Audio Preview', sublabel: 'Audio-Analyse über Router' }
  ],
  openrouter: [
    { value: 'anthropic/claude-3.5-sonnet', label: 'Claude 3.5 Sonnet', sublabel: 'OpenRouter' },
    { value: 'qwen/qwen-2-audio-7b-instruct', label: 'Qwen 2 Audio 7B Instruct', sublabel: 'Audio-Analyse & Verstehen' },
    { value: 'google/gemini-2.5-flash', label: 'Gemini 2.5 Flash', sublabel: 'OpenRouter' },
    { value: 'openai/gpt-4o', label: 'GPT-4o', sublabel: 'OpenRouter' }
  ],
  llmsrelay: [
    { value: 'claude-sonnet-5', label: 'Claude Sonnet 5', sublabel: 'LLMsRelay' },
    { value: 'claude-opus-5', label: 'Claude Opus 5', sublabel: 'LLMsRelay' },
    { value: 'claude-haiku-4.5', label: 'Claude Haiku 4.5', sublabel: 'LLMsRelay' },
    { value: 'gpt-5.5', label: 'GPT-5.5', sublabel: 'LLMsRelay' }
  ],
  '1min-ai': [
    { value: 'gpt-4o-mini', label: 'GPT-4o mini', sublabel: '1min.AI' },
    { value: 'gpt-4o', label: 'GPT-4o', sublabel: '1min.AI' },
    { value: 'gpt-4.1-mini', label: 'GPT-4.1 mini', sublabel: '1min.AI' },
    { value: 'deepseek-v4-pro', label: 'DeepSeek V4 Pro', sublabel: '1min.AI' },
    { value: 'deepseek-flash', label: 'DeepSeek Flash', sublabel: '1min.AI' },
    { value: 'qwen3-max', label: 'Qwen3 Max', sublabel: '1min.AI' },
    { value: 'glm-5', label: 'GLM-5', sublabel: '1min.AI' }
  ],
  ollama: [
    { value: 'llama3.3', label: 'Llama 3.3', sublabel: 'Lokales Standardmodell' },
    { value: 'qwen2.5-coder', label: 'Qwen 2.5 Coder', sublabel: 'Spezialisiert auf Code' },
    { value: 'mistral', label: 'Mistral', sublabel: 'Kompakt & zuverlässig' }
  ],
  'ollama-cloud': [
    { value: 'gpt-oss:120b', label: 'GPT-OSS 120B', sublabel: 'Ollama Cloud Flaggschiff' },
    { value: 'deepseek-v3.1:671b', label: 'DeepSeek V3.1 671B', sublabel: 'Ollama Cloud Reasoning & Code' },
    { value: 'qwen3-coder:480b', label: 'Qwen3 Coder 480B', sublabel: 'Ollama Cloud Coding Spezialist' },
    { value: 'gemma2', label: 'Gemma 2', sublabel: 'Kompakt & schnell' }
  ],
  demucs: [
    { value: 'htdemucs', label: 'HTDemucs v4 (4 Stems)', sublabel: 'Vocals, Drums, Bass, Other' },
    { value: 'htdemucs_6s', label: 'HTDemucs v4 (6 Stems)', sublabel: 'Vocals, Drums, Bass, Guitar, Piano, Other' },
    { value: 'htdemucs_ft', label: 'HTDemucs Fine-Tuned', sublabel: 'Feinjustiert für Vocals & Drums' },
    { value: 'mdx_extra', label: 'MDX-Net Extra', sublabel: 'Acapella & Vocal Isolierung' }
  ],
  replicate: [
    { value: 'cjwbw/demucs', label: 'Demucs v4 (Replicate)', sublabel: 'Demucs Hybrid Transformer' },
    { value: 'lucataco/demucs', label: 'Demucs v4 Fast', sublabel: 'Schnelle Stem Separation' }
  ],
  mistral: [
    { value: 'mistral-large-latest', label: 'Mistral Large Latest', sublabel: 'Flaggschiff Reasoning & Code' },
    { value: 'codestral-latest', label: 'Codestral Latest', sublabel: 'Spezialisiert auf Code-Generierung' },
    { value: 'mistral-small-latest', label: 'Mistral Small Latest', sublabel: 'Schnell & effizient' }
  ],
  xai: [
    { value: 'grok-3', label: 'Grok 3', sublabel: 'xAI Flaggschiff-Modell' },
    { value: 'grok-3-mini', label: 'Grok 3 Mini', sublabel: 'Schnelles Reasoning' }
  ],
  cohere: [
    { value: 'command-a-03-2025', label: 'Command A', sublabel: 'Enterprise Text & RAG' },
    { value: 'command-r-plus', label: 'Command R+', sublabel: 'Komplexe Tool-Nutzung' }
  ],
  together: [
    { value: 'meta-llama/Llama-3.3-70B-Instruct-Turbo', label: 'Llama 3.3 70B Turbo', sublabel: 'Schnell & leistungsstark' },
    { value: 'deepseek-ai/DeepSeek-R1', label: 'DeepSeek R1', sublabel: 'Open Reasoning' },
    { value: 'Qwen/Qwen2.5-Coder-32B-Instruct', label: 'Qwen 2.5 Coder 32B', sublabel: 'Coding Spezialist' }
  ],
  nvidia: [
    { value: 'meta/llama-3.3-70b-instruct', label: 'Llama 3.3 70B Instruct', sublabel: 'NVIDIA NIM' },
    { value: 'nvidia/llama-3.1-nemotron-70b-instruct', label: 'Llama 3.1 Nemotron 70B Instruct', sublabel: 'NVIDIA NIM' },
    { value: 'deepseek-ai/deepseek-r1', label: 'DeepSeek R1', sublabel: 'NVIDIA NIM' },
    { value: 'qwen/qwen2.5-coder-32b-instruct', label: 'Qwen 2.5 Coder 32B', sublabel: 'NVIDIA NIM' },
    { value: 'microsoft/phi-4', label: 'Phi-4', sublabel: 'Microsoft über NVIDIA NIM' }
  ],
  fireworks: [
    { value: 'accounts/fireworks/models/llama-v3p3-70b-instruct', label: 'Llama 3.3 70B Instruct', sublabel: 'Fireworks Fast Inference' },
    { value: 'accounts/fireworks/models/deepseek-r1', label: 'DeepSeek R1', sublabel: 'Fireworks Reasoning' }
  ],
  perplexity: [
    { value: 'sonar-pro', label: 'Sonar Pro', sublabel: 'Web-Suche & tiefe Recherche' },
    { value: 'sonar', label: 'Sonar', sublabel: 'Schnelle Online-Antworten' },
    { value: 'sonar-reasoning-pro', label: 'Sonar Reasoning Pro', sublabel: 'Reasoning mit Web-Zugriff' }
  ],
  sambanova: [
    { value: 'Meta-Llama-3.3-70B-Instruct', label: 'Llama 3.3 70B Instruct', sublabel: 'SambaNova RDU Speed' },
    { value: 'DeepSeek-R1', label: 'DeepSeek R1', sublabel: 'SambaNova Reasoning' }
  ],
  cerebras: [
    { value: 'llama-3.3-70b', label: 'Llama 3.3 70B', sublabel: 'Wafer-Scale Ultra-Speed' },
    { value: 'llama3.1-8b', label: 'Llama 3.1 8B', sublabel: 'Instant Inference' }
  ],
  cloudflare: [
    { value: '@cf/meta/llama-3.3-70b-instruct-fp8-fast', label: 'Llama 3.3 70B FP8 Fast', sublabel: 'Cloudflare Workers AI' },
    { value: '@cf/qwen/qwen2.5-coder-32b-instruct', label: 'Qwen 2.5 Coder 32B', sublabel: 'Cloudflare Coding' }
  ],
  scaleway: [
    { value: 'llama-3.3-70b-instruct', label: 'Llama 3.3 70B Instruct', sublabel: 'Scaleway EU Cloud' },
    { value: 'qwen2.5-coder-32b-instruct', label: 'Qwen 2.5 Coder 32B', sublabel: 'Scaleway EU Coding' }
  ],
  fal: [
    { value: 'fal-ai/flux/dev', label: 'FLUX.1 [dev]', sublabel: 'Hochwertige Bildgenerierung' },
    { value: 'fal-ai/flux/schnell', label: 'FLUX.1 [schnell]', sublabel: 'Ultraschnelle Bildgenerierung' }
  ],
  runway: [
    { value: 'gen4_turbo', label: 'Gen-4 Turbo', sublabel: 'Schnelle Video-Generierung' },
    { value: 'gen3a_turbo', label: 'Gen-3 Alpha Turbo', sublabel: 'Image-to-Video' }
  ],
  stability: [
    { value: 'sd3.5-large', label: 'Stable Diffusion 3.5 Large', sublabel: 'Flaggschiff Bildgenerierung' },
    { value: 'sd3.5-large-turbo', label: 'Stable Diffusion 3.5 Turbo', sublabel: 'Schnelle Bildgenerierung' }
  ],
  deepgram: [
    { value: 'nova-3', label: 'Nova-3', sublabel: 'Neueste Speech-to-Text Engine' },
    { value: 'nova-2', label: 'Nova-2', sublabel: 'Bewährte Transkription' }
  ],
  assemblyai: [
    { value: 'universal-2', label: 'Universal-2', sublabel: 'Präzise Spracherkennung' },
    { value: 'slam-1', label: 'SLAM-1', sublabel: 'Spezialisiertes Audio-Modell' }
  ],
  opencode: [
    { value: 'glm-5.3', label: 'GLM 5.3', sublabel: 'OpenCode Inference (OpenAI-kompatibel)' },
    { value: 'kimi-k2.5', label: 'Kimi K2.5', sublabel: 'OpenCode Inference' },
    { value: 'minimax-m2.5', label: 'MiniMax M2.5', sublabel: 'OpenCode Inference' }
  ],
  orcarouter: [
    { value: 'orcarouter/auto', label: 'OrcaRouter Auto', sublabel: 'Adaptive Routing • Automatische Modellwahl' },
    { value: 'openai/gpt-5.1', label: 'GPT-5.1 (OrcaRouter)', sublabel: 'OpenAI Flagship' },
    { value: 'anthropic/claude-sonnet-5', label: 'Claude Sonnet 5 (OrcaRouter)', sublabel: 'Anthropic' },
    { value: 'google/gemini-4-argon', label: 'Gemini 4 Argon (OrcaRouter)', sublabel: 'Google' },
    { value: 'deepseek/deepseek-chat', label: 'DeepSeek Chat (OrcaRouter)', sublabel: 'DeepSeek' }
  ],
  custom: [
    { value: 'gpt-4o', label: 'GPT-4o', sublabel: 'Omni Multimodal' , sublabelKey: 'services.apiProfile.modelSublabels.gpt4o'},
    { value: 'gpt-4o-audio-preview', label: 'GPT-4o Audio Preview', sublabel: 'Audio-Verständnis' , sublabelKey: 'services.apiProfile.modelSublabels.gpt4oAudio'},
    { value: 'qwen2-audio-instruct', label: 'Qwen2-Audio Instruct', sublabel: 'Multimodale Audio-Analyse' },
    { value: 'whisper-large-v3', label: 'Whisper Large v3', sublabel: 'Audio-Transkription & Analyse' , sublabelKey: 'services.apiProfile.modelSublabels.whisperGroq'},
    { value: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash', sublabel: 'Schnell & Audio-fähig' , sublabelKey: 'services.apiProfile.modelSublabels.gemini38'}
  ]
};

export const CAPABILITY_OPTIONS = [
  { id: 'chat', label: 'Chat & Code', labelKey: 'settings.capabilities.chat.label', icon: '💬', desc: 'LLM text generation & coding', descKey: 'settings.capabilities.chat.desc' },
  { id: 'image', label: 'Image', labelKey: 'settings.capabilities.image.label', icon: '🎨', desc: 'Image generation & inpainting', descKey: 'settings.capabilities.image.desc' },
  { id: 'audio', label: 'Voice', labelKey: 'settings.capabilities.audio.label', icon: '🎙️', desc: 'Text-to-Speech, Voice Cloning & STT', descKey: 'settings.capabilities.audio.desc' },
  { id: 'video', label: 'Video', labelKey: 'settings.capabilities.video.label', icon: '🎥', desc: 'Generative videos & animation', descKey: 'settings.capabilities.video.desc' },
  { id: 'music', label: 'Music & Songs', labelKey: 'settings.capabilities.music.label', icon: '🎵', desc: 'Generative music, instrumentals & SFX', descKey: 'settings.capabilities.music.desc' },
  { id: 'stems', label: 'Stem Separation', labelKey: 'settings.capabilities.stems.label', icon: '🎛️', desc: 'Demucs & isolating vocals, drums, bass & instruments', descKey: 'settings.capabilities.stems.desc' },
  { id: 'embeddings', label: 'Embeddings / Rerank', labelKey: 'settings.capabilities.embeddings.label', icon: '🧠', desc: 'Semantic vector search & RAG', descKey: 'settings.capabilities.embeddings.desc' }
];

export default function ApiProfileModal({ isOpen, onClose, endpoint = null }) {
  const { t } = useTranslation();
  const {
    settings,
    updateSettings,
    endpoints,
    addEndpoint,
    updateEndpoint,
    providerModelsCache,
    syncProviderModels
  } = useApp();

  const getProviderDisplayName = (prov) => {
    const key = `settings.apiProfileModal.providerNames.${prov.id}`;
    const translated = t(key);
    return translated !== key ? translated : prov.name;
  };

  const getProviderTag = (prov) => {
    const key = `settings.apiProfileModal.providerTags.${prov.id}`;
    const translated = t(key);
    return translated !== key ? translated : prov.tag;
  };

  const getProviderHint = (prov) => {
    const key = `settings.apiProfileModal.providerHints.${prov.id}`;
    const translated = t(key);
    return translated !== key ? translated : prov.keyHint;
  };

  const [savedEndpointId, setSavedEndpointId] = useState(endpoint?.id || null);
  const isEditing = Boolean(endpoint?.id || savedEndpointId);
  const [wizardStep, setWizardStep] = useState(1);
  const [showKey, setShowKey] = useState(false);
  const [isCustomModelMode, setIsCustomModelMode] = useState(false);

  // Form Fields
  const [selectedProviderId, setSelectedProviderId] = useState('openai');
  const [formName, setFormName] = useState('OpenAI Direct');
  const [formEndpoint, setFormEndpoint] = useState('https://api.openai.com/v1/chat/completions');
  const [formImgEndpoint, setFormImgEndpoint] = useState('https://api.openai.com/v1/images/generations');
  const [formApiKey, setFormApiKey] = useState('');
  const [formCapabilities, setFormCapabilities] = useState(['chat', 'image']);
  const [formCustomPrompt, setFormCustomPrompt] = useState('');
  const [formDefaultModel, setFormDefaultModel] = useState('gpt-4o');
  const [formDefaultImgModel, setFormDefaultImgModel] = useState('dall-e-3');

  // Provider options for searchable dropdown
  const providerSelectOptions = useMemo(() => (
    PROVIDER_OPTIONS.map(prov => {
      const pName = getProviderDisplayName(prov);
      const pTag = getProviderTag(prov);
      return {
        value: prov.id,
        label: pName,
        sublabel: `${pTag}${prov.endpoint ? ` • ${prov.endpoint}` : ''}`,
        badge: pTag,
        icon: prov.icon
      };
    })
  ), [t]);

  // Model options for dropdown
  const modelOptions = useMemo(() => {
    const presets = PROVIDER_MODEL_PRESETS[selectedProviderId] || PROVIDER_MODEL_PRESETS['custom'] || [];
    const list = presets.map(p => ({
      ...p,
      sublabel: p.sublabelKey ? t(p.sublabelKey) : p.sublabel
    }));

    // Append models cached from server
    const epCached = providerModelsCache?.[endpoint?.id]?.chatModels;
    const provCached = providerModelsCache?.[selectedProviderId]?.chatModels;
    const cachedList = Array.isArray(epCached) ? epCached : (Array.isArray(provCached) ? provCached : []);

    cachedList.forEach(m => {
      if (!list.some(item => item.value === m.id)) {
        list.push({
          value: m.id,
          label: m.name || m.label || m.id,
          sublabel: m.desc || m.category || t('settings.apiProfileModal.loadedFromProvider'),
          pricing: m.pricing
        });
      }
    });

    // If current model is not in presets: prepend at top
    if (formDefaultModel && !list.some(item => item.value === formDefaultModel)) {
      list.unshift({
        value: formDefaultModel,
        label: formDefaultModel,
        sublabel: t('settings.apiProfileModal.currentlyEntered')
      });
    }

    return list;
  }, [selectedProviderId, providerModelsCache, endpoint?.id, formDefaultModel, t]);

  // Diagnostics & Health check
  const [testStatus, setTestStatus] = useState(null);

  // Populate or reset form whenever modal opens or endpoint changes
  useEffect(() => {
    if (isOpen) {
      if (endpoint) {
        // Edit mode
        setSavedEndpointId(endpoint.id || null);
        setSelectedProviderId(endpoint.type || (endpoint.endpoint?.includes('kie.ai') ? 'kie' : 'custom'));
        setFormName(endpoint.name || t('settings.apiProfileModal.defaultEndpointName'));
        setFormEndpoint(endpoint.endpoint || '');
        setFormImgEndpoint(endpoint.imgEndpoint || '');
        setFormApiKey(endpoint.apiKey || '');
        setFormCapabilities(Array.isArray(endpoint.capabilities) && endpoint.capabilities.length > 0 ? endpoint.capabilities : ['chat']);
        setFormCustomPrompt(endpoint.customPrompt || '');
        setFormDefaultModel(endpoint.defaultModel || 'gpt-4o');
        setFormDefaultImgModel(endpoint.defaultImgModel || '4o-image-api');
        setWizardStep(1);
      } else {
        // New mode: Default to OpenAI template
        setSavedEndpointId(null);
        applyProviderTemplate('openai');
        setWizardStep(1);
      }
      setTestStatus(null);
    }
  }, [isOpen, endpoint]);

  const liveEndpoint = useMemo(() => {
    const targetId = savedEndpointId || endpoint?.id;
    if (!targetId) return null;
    return (endpoints || []).find(e => e.id === targetId) || endpoint || null;
  }, [endpoints, savedEndpointId, endpoint]);

  if (!isOpen) return null;

  const applyProviderTemplate = (provId) => {
    setSelectedProviderId(provId);
    const tmpl = PROVIDER_OPTIONS.find(p => p.id === provId) || PROVIDER_OPTIONS[0];
    setFormName(getProviderDisplayName(tmpl));
    setFormEndpoint(tmpl.endpoint);
    setFormImgEndpoint(tmpl.imgEndpoint);
    setFormCapabilities(tmpl.defaultCapabilities || ['chat']);
    setFormDefaultModel(tmpl.defaultModel || 'gpt-4o');
    setFormDefaultImgModel(tmpl.defaultImgModel || '');
    
    // Auto-fill from existing settings keys if present
    if (settings?.keys?.[provId]) {
      setFormApiKey(settings.keys[provId]);
    } else if (provId === 'kie' && settings?.apiKey) {
      setFormApiKey(settings.apiKey);
    } else {
      setFormApiKey('');
    }
    setTestStatus(null);
  };

  const toggleCapability = (capId) => {
    setFormCapabilities(prev => {
      if (prev.includes(capId)) {
        if (prev.length <= 1) return prev; // Keep at least one
        return prev.filter(c => c !== capId);
      }
      return [...prev, capId];
    });
  };

  const upsertProfile = ({ skipAutoSync = false } = {}) => {
    if (!formEndpoint || !formEndpoint.trim()) {
      alert(t('settings.apiProfileModal.enterValidUrlAlert'));
      return null;
    }

    const targetId = savedEndpointId || endpoint?.id || `${selectedProviderId}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const existingEp = (endpoints || []).find(e => e.id === targetId) || endpoint;

    const endpointObj = {
      ...(existingEp || {}),
      id: targetId,
      name: (formName || t('settings.apiProfileModal.defaultEndpointName')).trim(),
      endpoint: formEndpoint.trim(),
      imgEndpoint: (formImgEndpoint || '').trim(),
      apiKey: (formApiKey || '').trim(),
      defaultModel: formDefaultModel || 'gpt-4o',
      defaultImgModel: formDefaultImgModel || '4o-image-api',
      type: selectedProviderId,
      capabilities: formCapabilities,
      customPrompt: formCustomPrompt.trim()
    };

    if (savedEndpointId || endpoint?.id) {
      updateEndpoint(targetId, endpointObj, { skipAutoSync });
    } else {
      addEndpoint(endpointObj, { skipAutoSync });
    }
    setSavedEndpointId(targetId);

    // Also sync key into global settings if applicable
    if (endpointObj.apiKey) {
      updateSettings({
        ...settings,
        keys: {
          ...settings?.keys,
          [selectedProviderId]: endpointObj.apiKey
        }
      });
    }

    return endpointObj;
  };

  const handleTestConnection = async () => {
    if (!formEndpoint) {
      setTestStatus({ loading: false, success: false, message: t('settings.apiProfileModal.enterUrlFirst') });
      return;
    }

    setTestStatus({ loading: true, message: t('settings.apiProfileModal.testingConnection') });
    try {
      const res = await testProviderConnection({
        endpoint: formEndpoint,
        apiKey: formApiKey,
        type: selectedProviderId,
        model: formDefaultModel,
        defaultModel: formDefaultModel
      });

      setTestStatus({
        loading: false,
        success: res.success,
        message: res.message,
        latencyMs: res.latencyMs
      });

      if (res.success) {
        const savedEp = upsertProfile({ skipAutoSync: true });
        if (savedEp) {
          setWizardStep(5);
          if (typeof syncProviderModels === 'function') {
            syncProviderModels(savedEp.id, {
              endpoint: savedEp.endpoint,
              apiKey: savedEp.apiKey,
              type: savedEp.type,
              customModels: savedEp.customModels || []
            });
          }
        }
      }
    } catch (err) {
      setTestStatus({
        loading: false,
        success: false,
        message: err.message || t('settings.apiProfileModal.connectionFailed')
      });
    }
  };

  const handleSave = () => {
    const savedEp = upsertProfile();
    if (!savedEp) return;
    onClose();
  };

  const handleSaveAndInspect = () => {
    const savedEp = upsertProfile({ skipAutoSync: true });
    if (!savedEp) return;
    setWizardStep(5);
    if (typeof syncProviderModels === 'function') {
      syncProviderModels(savedEp.id, {
        endpoint: savedEp.endpoint,
        apiKey: savedEp.apiKey,
        type: savedEp.type,
        customModels: savedEp.customModels || []
      });
    }
  };

  const currentProviderObj = PROVIDER_OPTIONS.find(p => p.id === selectedProviderId) || PROVIDER_OPTIONS[0];
  const isLocalEndpoint = (formEndpoint || '').includes('localhost') || (formEndpoint || '').includes('127.0.0.1');

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fade-in select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-[#101118] border border-ide-border rounded-2xl w-full ${wizardStep === 5 ? 'max-w-4xl' : 'max-w-3xl'} max-h-[90vh] shadow-2xl overflow-hidden flex flex-col transition-all`}
      >
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-ide-border/80 bg-ide-panel/90 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-teal-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Key className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                {isEditing ? t('settings.apiProfileModal.editProfileTitle', { name: formName }) : t('settings.apiProfileModal.connectNewApiTitle')}
                <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
                  {isEditing ? t('settings.apiProfileModal.editModeBadge') : t('settings.apiProfileModal.wizardBadge')}
                </span>
              </h2>
              <p className="text-[11px] text-gray-400">
                {isEditing 
                  ? t('settings.apiProfileModal.editSubtitle') 
                  : t('settings.apiProfileModal.newSubtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
            title={t('common.actions.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator Tabs */}
        <div className="px-5 py-2.5 bg-ide-card/40 border-b border-ide-border/60 flex items-center justify-between text-xs overflow-x-auto flex-shrink-0">
          <div className="flex items-center gap-1.5">
            {[
              { step: 1, label: t('settings.apiProfileModal.step1Label') },
              { step: 2, label: t('settings.apiProfileModal.step2Label') },
              { step: 3, label: t('settings.apiProfileModal.step3Label') },
              { step: 4, label: t('settings.apiProfileModal.step4Label') },
              { step: 5, label: t('settings.apiProfileModal.step5Label') }
            ].map(tab => (
              <button
                key={tab.step}
                type="button"
                onClick={() => setWizardStep(tab.step)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  wizardStep === tab.step
                    ? 'bg-purple-600 text-white shadow-sm'
                    : wizardStep > tab.step
                    ? 'bg-ide-card text-emerald-400 hover:text-white'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                {wizardStep > tab.step && <Check className="w-3 h-3 text-emerald-400" />}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 select-text">
          {/* STEP 1: PROVIDER TEMPLATE SELECTION */}
          {wizardStep === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <label className="text-xs font-semibold text-gray-200 block mb-1">
                  {t('settings.apiProfileModal.selectTemplateLabel', { count: PROVIDER_OPTIONS.length })}
                </label>
                <p className="text-[11px] text-gray-400 mb-3">
                  {t('settings.apiProfileModal.selectTemplateDesc')}
                </p>
                <SearchableSelect
                  value={selectedProviderId}
                  onChange={(val) => applyProviderTemplate(val)}
                  options={providerSelectOptions}
                  placeholder={t('settings.apiProfileModal.selectTemplatePlaceholder')}
                  searchPlaceholder={t('settings.apiProfileModal.searchProviderPlaceholder')}
                  searchable={true}
                  colorTheme="violet"
                  className="w-full"
                  buttonClassName="py-2.5 px-3.5 bg-ide-card text-xs font-medium"
                  dropdownClassName="!w-full !max-w-none"
                />
              </div>

              {/* Profile Name & Provider Details */}
              <div className="p-3.5 rounded-xl bg-ide-card/40 border border-ide-border space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-200">
                    {t('settings.apiProfileModal.profileNameLabel')}
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder={t('settings.apiProfileModal.profileNamePlaceholder')}
                    className="w-full bg-ide-panel border border-ide-border rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div className="p-3 rounded-lg bg-ide-panel/80 border border-ide-border/80 flex items-start gap-3 text-xs">
                  <span className="text-2xl shrink-0">{currentProviderObj.icon}</span>
                  <div className="space-y-0.5">
                    <div className="font-semibold text-white flex items-center gap-2">
                      <span>{getProviderDisplayName(currentProviderObj)}</span>
                      <span className="text-[10px] px-2 py-0.2 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
                        {getProviderTag(currentProviderObj)}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400">
                      {getProviderHint(currentProviderObj)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Step 1 Footer */}
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <span>{t('settings.apiProfileModal.nextCredentialsBtn')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: ENDPOINT URLS & API KEYS */}
          {wizardStep === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-3">
                {/* Chat URL */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-blue-400" />
                    <span>{t('settings.apiProfileModal.chatUrlLabel')}</span>
                  </label>
                  <input
                    type="text"
                    value={formEndpoint}
                    onChange={(e) => setFormEndpoint(e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-ide-card border border-ide-border rounded-lg px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
                  />
                </div>

                {/* API Key */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{t('settings.apiProfileModal.apiKeyLabel')}</span>
                    </label>
                    {currentProviderObj.docsUrl && (
                      <a
                        href={currentProviderObj.docsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-purple-400 hover:underline flex items-center gap-1"
                      >
                        <span>{t('settings.apiProfileModal.requestKeyLink')}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={formApiKey}
                      onChange={(e) => setFormApiKey(e.target.value)}
                      placeholder={isLocalEndpoint ? t('settings.apiProfileModal.localKeyPlaceholder') : t('settings.apiProfileModal.cloudKeyPlaceholder')}
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-purple-500 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey(!showKey)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1"
                      title={showKey ? t('settings.apiProfileModal.hideKeyTooltip') : t('settings.apiProfileModal.showKeyTooltip')}
                    >
                      {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Default Chat Model */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                      <span>{t('settings.apiProfileModal.defaultModelIdLabel')}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCustomModelMode(!isCustomModelMode)}
                      className="text-[10px] text-purple-400 hover:text-purple-300 font-medium transition-colors"
                    >
                      {isCustomModelMode ? t('settings.apiProfileModal.chooseFromDropdown') : t('settings.apiProfileModal.typeManualId')}
                    </button>
                  </div>

                  {isCustomModelMode ? (
                    <input
                      type="text"
                      value={formDefaultModel}
                      onChange={(e) => setFormDefaultModel(e.target.value)}
                      placeholder="e.g. gemini-2.5-flash, gpt-4o, claude-3-7-sonnet..."
                      className="w-full bg-ide-card border border-ide-border rounded-lg px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
                    />
                  ) : (
                    <SearchableSelect
                      value={formDefaultModel}
                      onChange={(val) => setFormDefaultModel(val)}
                      options={modelOptions}
                      placeholder={t('settings.apiProfileModal.defaultModelSelectPlaceholder')}
                      searchPlaceholder={t('settings.apiProfileModal.searchModelPlaceholder')}
                      colorTheme="violet"
                      className="w-full font-mono text-xs"
                    />
                  )}
                </div>

                {/* Optional Image Endpoint */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                    <span>{t('settings.apiProfileModal.imageEndpointLabel')}</span>
                  </label>
                  <input
                    type="text"
                    value={formImgEndpoint}
                    onChange={(e) => setFormImgEndpoint(e.target.value)}
                    placeholder={t('settings.apiProfileModal.imageEndpointPlaceholder')}
                    className="w-full bg-ide-card border border-ide-border rounded-lg px-3.5 py-2.5 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Step 2 Footer */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(1)}
                  className="px-3.5 py-2 rounded-lg bg-ide-card hover:bg-ide-subpanel text-gray-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('settings.apiProfileModal.backBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep(3)}
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <span>{t('settings.apiProfileModal.nextCapabilitiesBtn')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: CAPABILITIES & CUSTOM SYSTEM PROMPT */}
          {wizardStep === 3 && (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t('settings.apiProfileModal.capabilitiesLabel')}</span>
                </label>
                <p className="text-[11px] text-gray-400">
                  {t('settings.apiProfileModal.capabilitiesDesc')}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-1">
                  {CAPABILITY_OPTIONS.map(cap => {
                    const isSelected = formCapabilities.includes(cap.id);
                    return (
                      <button
                        key={cap.id}
                        type="button"
                        onClick={() => toggleCapability(cap.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between select-none ${
                          isSelected
                            ? 'bg-purple-600/15 border-purple-500/50 shadow-sm ring-1 ring-purple-500/30'
                            : 'bg-ide-card/50 border-ide-border hover:border-gray-500 text-gray-400'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xl">{cap.icon}</span>
                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] ${
                            isSelected ? 'bg-purple-600 border-purple-400 text-white' : 'border-gray-600 text-transparent'
                          }`}>
                            ✓
                          </div>
                        </div>
                        <div>
                          <div className={`text-xs font-semibold ${isSelected ? 'text-white' : 'text-gray-300'}`}>
                            {cap.labelKey ? t(cap.labelKey) : cap.label}
                          </div>
                          <div className="text-[9px] text-gray-400 leading-tight mt-0.5">
                            {cap.descKey ? t(cap.descKey) : cap.desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Pre-Prompt */}
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
                    <span>{t('settings.apiProfileModal.customPromptLabel')}</span>
                  </label>
                  <span className="text-[10px] text-gray-400">{t('settings.apiProfileModal.optionalLabel')}</span>
                </div>
                <textarea
                  rows={4}
                  value={formCustomPrompt}
                  onChange={(e) => setFormCustomPrompt(e.target.value)}
                  placeholder={t('settings.apiProfileModal.customPromptPlaceholder')}
                  className="w-full bg-ide-card border border-ide-border rounded-lg p-3 text-white text-xs font-mono focus:outline-none focus:border-purple-500 leading-relaxed"
                />
                <p className="text-[11px] text-gray-400">
                  {t('settings.apiProfileModal.customPromptHint')}
                </p>
              </div>

              {/* Step 3 Footer */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  className="px-3.5 py-2 rounded-lg bg-ide-card hover:bg-ide-subpanel text-gray-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('settings.apiProfileModal.backBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep(4)}
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <span>{t('settings.apiProfileModal.nextTestSaveBtn')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: DIAGNOSTICS, SUMMARY & SAVE */}
          {wizardStep === 4 && (
            <div className="space-y-4 animate-fade-in">
              {/* Test Connection Button & Result */}
              <div className="p-4 rounded-xl bg-ide-card/50 border border-ide-border space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <span>{t('settings.apiProfileModal.testSectionTitle')}</span>
                    </div>
                    <div className="text-[11px] text-gray-400">
                      {t('settings.apiProfileModal.testSectionDesc')}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testStatus?.loading}
                    className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    {testStatus?.loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    <span>{testStatus?.loading ? t('settings.apiProfileModal.testingBtn') : t('settings.apiProfileModal.testConnectionBtn')}</span>
                  </button>
                </div>

                {testStatus && (
                  <div className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 animate-fade-in ${
                    testStatus.loading
                      ? 'bg-ide-card/60 border-ide-border text-gray-300'
                      : testStatus.success
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-red-500/15 border-red-500/40 text-red-300'
                  }`}>
                    {testStatus.loading ? (
                      <Loader2 className="w-4 h-4 animate-spin text-purple-400 shrink-0 mt-0.5" />
                    ) : testStatus.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {testStatus.loading ? t('settings.apiProfileModal.checkRunningTitle') : testStatus.success ? t('settings.apiProfileModal.connectedSuccessTitle') : t('settings.apiProfileModal.connectionErrorTitle')}
                      </div>
                      <div className="text-[11px] opacity-90">{testStatus.message}</div>
                      {testStatus.latencyMs !== undefined && (
                        <div className="text-[10px] text-gray-400 font-mono mt-0.5">
                          {t('settings.apiProfileModal.latencyLabel', { ms: testStatus.latencyMs })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Summary Box */}
              <div className="p-3.5 rounded-xl bg-ide-card/40 border border-ide-border text-xs space-y-1.5">
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                  <span>{t('settings.apiProfileModal.summaryTitle')}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-gray-300">
                  <div><span className="text-gray-500">{t('settings.apiProfileModal.summaryName')}</span> {formName}</div>
                  <div><span className="text-gray-500">{t('settings.apiProfileModal.summaryProvider')}</span> {getProviderDisplayName(currentProviderObj)}</div>
                  <div className="truncate"><span className="text-gray-500">{t('settings.apiProfileModal.summaryEndpoint')}</span> {formEndpoint}</div>
                  <div><span className="text-gray-500">{t('settings.apiProfileModal.summaryCapabilities')}</span> {formCapabilities.join(', ')}</div>
                  {formCustomPrompt && (
                    <div className="col-span-1 sm:col-span-2 text-[10px] text-purple-300 bg-purple-500/10 p-2 rounded border border-purple-500/20">
                      <span className="font-semibold">{t('settings.apiProfileModal.summaryPrompt')}</span> {formCustomPrompt.slice(0, 100)}{formCustomPrompt.length > 100 ? '...' : ''}
                    </div>
                  )}
                </div>
              </div>

              {/* Step 4 Footer */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(3)}
                  className="px-3.5 py-2 rounded-lg bg-ide-card hover:bg-ide-subpanel text-gray-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('settings.apiProfileModal.backBtn')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>{isEditing ? t('settings.apiProfileModal.updateProfileBtn') : t('settings.apiProfileModal.saveProfileBtn')}</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: INSPECT MODELS & OPTIONS */}
          {wizardStep === 5 && (
            <div className="space-y-4 animate-fade-in">
              {liveEndpoint ? (
                <div className="border border-ide-border/80 rounded-xl overflow-hidden bg-ide-panel">
                  <ModelInspectorContent
                    endpoint={liveEndpoint}
                    onClose={onClose}
                    embedded={true}
                  />
                </div>
              ) : (
                <div className="p-6 rounded-xl bg-ide-card/40 border border-ide-border text-center space-y-3">
                  <Layers className="w-8 h-8 mx-auto text-purple-400 opacity-80" />
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-white">
                      {t('settings.apiProfileModal.inspectNotSavedTitle')}
                    </h3>
                    <p className="text-xs text-gray-400 max-w-md mx-auto">
                      {t('settings.apiProfileModal.inspectNotSavedDesc')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveAndInspect}
                    className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t('settings.apiProfileModal.saveAndInspectBtn')}</span>
                  </button>
                </div>
              )}

              {/* Step 5 Footer */}
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setWizardStep(4)}
                  className="px-3.5 py-2 rounded-lg bg-ide-card hover:bg-ide-subpanel text-gray-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t('settings.apiProfileModal.backBtn')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (liveEndpoint) {
                      upsertProfile({ skipAutoSync: true });
                    }
                    onClose();
                  }}
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>{t('settings.apiProfileModal.doneBtn')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

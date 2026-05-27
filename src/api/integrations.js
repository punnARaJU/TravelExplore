import { base44 } from './firebaseClient';

export async function uploadFile(file) {
  if (!base44?.integrations?.Core?.UploadFile) {
    throw new Error('Upload integration is not available.');
  }

  return base44.integrations.Core.UploadFile(file);
}

export async function invokeLLM(options) {
  if (!base44?.integrations?.Core?.InvokeLLM) {
    throw new Error('AI integration is not available.');
  }

  return base44.integrations.Core.InvokeLLM(options);
}

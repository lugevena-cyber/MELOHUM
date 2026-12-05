import { hydrateRoot } from 'react-dom/client';
import { AiSettingsPage } from './pages/ai-settings-page';

const root=document.getElementById('ai-settings-app');
if(root)hydrateRoot(root,<AiSettingsPage />);

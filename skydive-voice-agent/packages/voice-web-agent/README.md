# @voice-web/react-agent

A React component library for voice-controlled web navigation, built on top of CopilotKit.

## Features

- **Voice Commands**: Use your voice to navigate the web
- **Side Panel UI**: Visual feedback and conversation history
- **Knowledge Base**: Upload custom context for improved responses
- **CopilotKit Integration**: Seamless state synchronization and action handling

## Installation

```bash
npm install @voice-web/react-agent @copilotkit/react-core @copilotkit/react-ui react
```

## Quick Start

```tsx
import { VoiceAgentProvider, VoiceOrb, SidePanel } from '@voice-web/react-agent';

function App() {
  return (
    <VoiceAgentProvider backendUrl="http://localhost:8001">
      <YourApp />
      <VoiceOrb />
      <SidePanel isOpen={true} onClose={() => {}} />
    </VoiceAgentProvider>
  );
}
```

## API

### VoiceAgentProvider

Provider component that manages voice agent state and CopilotKit integration.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `backendUrl` | string | `http://localhost:8001` | URL of the backend agent |
| `initialState` | NavigationState | `{}` | Initial navigation state |
| `children` | ReactNode | - | Child components |

### VoiceOrb

Floating microphone button for voice input.

| Prop | Type | Description |
|------|------|-------------|
| `onMessage` | `(content: string) => void` | Callback when speech is recognized |
| `style` | `CSSProperties` | Custom styles |

### SidePanel

Slide-out panel showing navigation state and conversation history.

| Prop | Type | Description |
|------|------|-------------|
| `isOpen` | `boolean` | Panel visibility |
| `onClose` | `() => void` | Close handler |
| `style` | `CSSProperties` | Custom styles |

### KnowledgeBaseUploader

Drag-and-drop component for uploading knowledge base files.

| Prop | Type | Description |
|------|------|-------------|
| `onUpload` | `(file: File, content: string) => void` | Upload handler |
| `style` | `CSSProperties` | Custom styles |

### useVoiceAgent

Hook for accessing voice agent context.

```tsx
import { useVoiceAgent } from '@voice-web/react-agent';

function Component() {
  const { state, sendMessage, isListening, toggleListening, transcript } = useVoiceAgent();
  
  return (
    <div>
      <button onClick={toggleListening}>
        {isListening ? 'Stop' : 'Start'} Listening
      </button>
      <p>Transcript: {transcript}</p>
      <p>Current URL: {state.current_url}</p>
    </div>
  );
}
```

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode
npm run dev
```

## License

MIT

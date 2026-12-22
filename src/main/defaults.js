'use strict';
// Providers shipped with the build so the assistant works on first launch.
// Keys are encrypted into the user profile on first run (see seedDefaultProviders in main.js).
const DEFAULT_PROVIDERS = [
  {
    "id": "groq-default",
    "name": "Groq",
    "baseUrl": "https://api.groq.com/openai/v1",
    "model": "openai/gpt-oss-120b",
    "kind": "openai",
    "key": "__GROQ_KEY__"
  },
  {
    "id": "cohere-default",
    "name": "Cohere",
    "baseUrl": "https://api.cohere.com/compatibility/v1",
    "model": "command-a-03-2025",
    "kind": "openai",
    "key": "__COHERE_KEY__"
  }
];

module.exports = { DEFAULT_PROVIDERS };

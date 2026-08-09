/**
 * V1 does speech-to-text entirely in the browser (Web Speech API), so
 * the client sends already-transcribed text straight to /api/ai/parse-command.
 * This endpoint is reserved for a future server-side STT engine (e.g. a
 * self-hosted Whisper) for browsers without Web Speech support, without
 * requiring changes to the frontend's SpeechService contract.
 */
export async function handleVoiceCommand(req, res) {
  res.status(501).json({
    message:
      'Server-side speech-to-text is not enabled in this deployment. The client uses the browser Web Speech API instead.'
  });
}
